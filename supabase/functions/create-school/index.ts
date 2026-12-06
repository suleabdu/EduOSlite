import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';
import { corsHeaders } from '../_shared/cors.ts';

const json = (req: Request, status: number, body: unknown) => new Response(JSON.stringify(body), {
  status,
  headers: { ...corsHeaders(req), 'Content-Type': 'application/json' },
});

/** Supabase now injects named key maps; retain legacy-key fallback for older projects. */
function readNamedKey(variable: string): string | undefined {
  const raw = Deno.env.get(variable);
  if (!raw) return undefined;
  try {
    const parsed = JSON.parse(raw) as Record<string, unknown>;
    const preferred = parsed.default;
    if (typeof preferred === 'string' && preferred.trim()) return preferred.trim();
    const first = Object.values(parsed).find((value): value is string => typeof value === 'string' && value.trim().length > 0);
    return first;
  } catch {
    console.error(`[create-school] ${variable} was present but was not valid JSON.`);
    return undefined;
  }
}

/** Never accept an anon/publishable key for privileged database writes. */
function isServerSecretKey(key: string): boolean {
  if (key.startsWith('sb_secret_')) return true;
  const segments = key.split('.');
  if (segments.length !== 3) return false;
  try {
    const payload = segments[1].replace(/-/g, '+').replace(/_/g, '/');
    const decoded = atob(payload.padEnd(Math.ceil(payload.length / 4) * 4, '='));
    const claims = JSON.parse(decoded) as { role?: string };
    return claims.role === 'service_role';
  } catch {
    return false;
  }
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders(req) });
  if (req.method !== 'POST') return json(req, 405, { error: 'Method not allowed.' });

  const url = Deno.env.get('SUPABASE_URL');
  const anonKey = readNamedKey('SUPABASE_PUBLISHABLE_KEYS') ?? Deno.env.get('SUPABASE_ANON_KEY') ?? undefined;
  const serviceKey = readNamedKey('SUPABASE_SECRET_KEYS') ?? Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? undefined;
  if (!url || !anonKey || !serviceKey) {
    console.error('[create-school] Required Supabase URL or injected client keys are unavailable.');
    return json(req, 500, { error: 'Server configuration is incomplete. Check the Supabase Edge Function runtime configuration.', code: 'SUPABASE_FUNCTION_CONFIG_MISSING' });
  }
  if (!isServerSecretKey(serviceKey)) {
    console.error('[create-school] The configured admin key is not a recognised Supabase secret/service_role key.');
    return json(req, 500, {
      error: 'The school-creation function is not configured with a server-side Supabase secret key. It must use SUPABASE_SECRET_KEYS (default) or the legacy SUPABASE_SERVICE_ROLE_KEY. Never use the publishable/anon key for backend writes.',
      code: 'SUPABASE_SERVER_SECRET_INVALID',
    });
  }

  const authorization = req.headers.get('Authorization');
  if (!authorization) return json(req, 401, { error: 'Sign-in is required. Sign in to the Platform Admin portal again.' });

  const userClient = createClient(url, anonKey, {
    global: { headers: { Authorization: authorization } },
    auth: { autoRefreshToken: false, persistSession: false },
  });
  const { data: authData, error: authError } = await userClient.auth.getUser();
  if (authError || !authData.user) {
    console.warn('[create-school] Caller session verification failed:', authError?.message ?? 'No user returned');
    return json(req, 401, { error: 'Your session could not be verified. Sign out and sign in again.' });
  }

  // The signed-in user's JWT is used only to verify their Platform Admin row.
  const { data: adminRow, error: adminCheckError } = await userClient
    .from('platform_admins')
    .select('user_id')
    .eq('user_id', authData.user.id)
    .maybeSingle();
  if (adminCheckError) {
    console.error('[create-school] Platform-admin lookup failed:', {
      userId: authData.user.id,
      code: adminCheckError.code,
      message: adminCheckError.message,
    });
    return json(req, 500, {
      error: 'SchoolOS could not verify your Platform Super Admin permission. Confirm the Release 1.3.2 authentication migration and platform_admins read policy.',
      code: adminCheckError.code ?? 'PLATFORM_ADMIN_LOOKUP_FAILED',
    });
  }
  if (!adminRow) {
    console.warn('[create-school] Authenticated user is not registered as a Platform Super Admin:', authData.user.id);
    return json(req, 403, {
      error: 'This signed-in account is not registered as a Platform Super Admin. Add this user to public.platform_admins, then sign out and sign in again.',
      code: 'PLATFORM_ADMIN_REQUIRED',
    });
  }

  let body: Record<string, unknown>;
  try { body = await req.json(); } catch { return json(req, 400, { error: 'Invalid request body.' }); }

  const name = String(body.name ?? '').trim();
  const slug = String(body.slug ?? '').trim().toLowerCase();
  const ownerName = String(body.owner_name ?? '').trim();
  const ownerEmail = String(body.owner_email ?? '').trim().toLowerCase();
  if (name.length < 3 || !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug) || slug.length > 80 || ownerName.length < 2 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(ownerEmail)) {
    return json(req, 400, { error: 'Provide a school name of at least 3 characters, a valid URL slug, administrator name and valid email address.' });
  }

  // This client uses the server-only Supabase secret/service-role key. It is
  // never sent to the browser. RLS is bypassed by service_role, but PostgreSQL
  // table privileges must still be granted explicitly (Release 1.3.5 migration).
  const admin = createClient(url, serviceKey, { auth: { autoRefreshToken: false, persistSession: false } });
  const { data: school, error: schoolError } = await admin.from('schools')
    .insert({ name, slug, status: 'pending' }).select('id,name,slug,status').single();
  if (schoolError || !school) {
    const pgCode = schoolError?.code;
    console.error('[create-school] School insert failed:', {
      code: pgCode,
      message: schoolError?.message ?? 'No school returned',
      details: schoolError?.details,
      hint: schoolError?.hint,
    });
    if (pgCode === '42501' || /permission denied for table/i.test(schoolError?.message ?? '')) {
      return json(req, 500, {
        error: 'The backend Supabase role is missing database privileges on public.schools. Apply migration 20261206_school_creation_service_role_grants.sql in the Supabase SQL Editor. Also confirm that this function uses the server-side secret/service_role key, not the anon/publishable key.',
        code: 'SCHOOL_DATABASE_PRIVILEGE_MISSING',
        database_code: pgCode ?? '42501',
      });
    }
    if (pgCode === '23505') {
      return json(req, 409, { error: 'A school with this web address/slug already exists. Choose a different slug.', code: 'SCHOOL_SLUG_ALREADY_EXISTS' });
    }
    return json(req, 500, {
      error: schoolError?.message ?? 'School could not be created.',
      code: pgCode ?? 'SCHOOL_INSERT_FAILED',
    });
  }

  const { error: publicSiteError } = await admin.from('school_public_sites').insert({
    school_id: school.id, slug, display_name: name, admissions_open: false, published: false,
  });
  if (publicSiteError) {
    await admin.from('schools').delete().eq('id', school.id);
    console.error('[create-school] Public site setup failed:', publicSiteError.message);
    return json(req, 500, { error: `The school record was created but its public site could not be initialised: ${publicSiteError.message}`, code: publicSiteError.code ?? 'SCHOOL_SITE_SETUP_FAILED' });
  }

  const { data: invitation, error: inviteError } = await admin.auth.admin.inviteUserByEmail(ownerEmail, {
    data: { full_name: ownerName },
    redirectTo: Deno.env.get('APP_INVITE_REDIRECT_URL') ?? undefined,
  });
  if (inviteError || !invitation.user) {
    await admin.from('school_public_sites').delete().eq('school_id', school.id);
    await admin.from('schools').delete().eq('id', school.id);
    console.error('[create-school] Administrator invitation failed:', inviteError?.message ?? 'No invited user returned');
    return json(req, 400, { error: inviteError?.message ?? 'Administrator invitation could not be sent.', code: 'ADMIN_INVITATION_FAILED' });
  }

  const { error: profileError } = await admin.from('profiles').upsert({
    id: invitation.user.id, full_name: ownerName, email: ownerEmail,
  }, { onConflict: 'id' });
  const { error: membershipError } = await admin.from('school_memberships').insert({
    school_id: school.id, user_id: invitation.user.id, role: 'school_admin', status: 'active',
  });
  const { error: bandsError } = await admin.from('grade_bands').insert([
    { school_id: school.id, label: 'A', min_score: 70, max_score: 100, remark: 'Excellent', sort_order: 1 },
    { school_id: school.id, label: 'B', min_score: 60, max_score: 69.99, remark: 'Very Good', sort_order: 2 },
    { school_id: school.id, label: 'C', min_score: 50, max_score: 59.99, remark: 'Good', sort_order: 3 },
    { school_id: school.id, label: 'D', min_score: 45, max_score: 49.99, remark: 'Fair', sort_order: 4 },
    { school_id: school.id, label: 'E', min_score: 40, max_score: 44.99, remark: 'Pass', sort_order: 5 },
    { school_id: school.id, label: 'F', min_score: 0, max_score: 39.99, remark: 'Needs Improvement', sort_order: 6 },
  ]);
  if (profileError || membershipError || bandsError) {
    console.error('[create-school] Initial school setup incomplete:', {
      schoolId: school.id,
      profileError: profileError?.message,
      membershipError: membershipError?.message,
      bandsError: bandsError?.message,
    });
    return json(req, 500, {
      error: 'The school record was created, but its initial administrator or grading setup is incomplete. Check the Edge Function logs before retrying.',
      code: 'SCHOOL_INITIALISATION_INCOMPLETE',
      school_id: school.id,
    });
  }

  const { error: auditError } = await admin.from('audit_logs').insert({
    school_id: school.id,
    actor_user_id: authData.user.id,
    action: 'register_school',
    entity_type: 'school',
    entity_id: school.id,
    details: { school_name: name, administrator_email: ownerEmail },
  });
  if (auditError) console.warn('[create-school] Audit event could not be written:', auditError.message);

  return json(req, 201, { school, administrator_invited: true, message: 'School created and its first administrator invited.' });
});
