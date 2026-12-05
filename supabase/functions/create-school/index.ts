import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';
import { corsHeaders } from '../_shared/cors.ts';

const json = (req: Request, status: number, body: unknown) => new Response(JSON.stringify(body), {
  status,
  headers: { ...corsHeaders(req), 'Content-Type': 'application/json' },
});

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders(req) });
  if (req.method !== 'POST') return json(req, 405, { error: 'Method not allowed.' });

  const url = Deno.env.get('SUPABASE_URL');
  const anonKey = Deno.env.get('SUPABASE_ANON_KEY');
  const serviceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
  if (!url || !anonKey || !serviceKey) return json(req, 500, { error: 'Server configuration is incomplete.' });

  const authorization = req.headers.get('Authorization');
  if (!authorization) return json(req, 401, { error: 'Sign-in is required.' });

  const userClient = createClient(url, anonKey, { global: { headers: { Authorization: authorization } } });
  const admin = createClient(url, serviceKey, { auth: { autoRefreshToken: false, persistSession: false } });
  const { data: authData, error: authError } = await userClient.auth.getUser();
  if (authError || !authData.user) return json(req, 401, { error: 'Your session could not be verified.' });

  const { data: adminRow, error: adminError } = await admin
    .from('platform_admins').select('user_id').eq('user_id', authData.user.id).maybeSingle();
  if (adminError || !adminRow) return json(req, 403, { error: 'Only a platform super administrator can register schools.' });

  let body: Record<string, unknown>;
  try { body = await req.json(); } catch { return json(req, 400, { error: 'Invalid request body.' }); }

  const name = String(body.name ?? '').trim();
  const slug = String(body.slug ?? '').trim().toLowerCase();
  const ownerName = String(body.owner_name ?? '').trim();
  const ownerEmail = String(body.owner_email ?? '').trim().toLowerCase();
  if (name.length < 3 || !/^[a-z0-9-]{3,80}$/.test(slug) || ownerName.length < 2 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(ownerEmail)) {
    return json(req, 400, { error: 'Provide a school name, valid URL slug, administrator name and valid email address.' });
  }

  const { data: school, error: schoolError } = await admin.from('schools')
    .insert({ name, slug, status: 'pending' }).select('id,name,slug,status').single();
  if (schoolError || !school) return json(req, 400, { error: schoolError?.message ?? 'School could not be created.' });

  const { error: publicSiteError } = await admin.from('school_public_sites').insert({
    school_id: school.id, slug, display_name: name, admissions_open: false, published: false,
  });
  if (publicSiteError) {
    await admin.from('schools').delete().eq('id', school.id);
    return json(req, 400, { error: publicSiteError.message });
  }

  const { data: invitation, error: inviteError } = await admin.auth.admin.inviteUserByEmail(ownerEmail, {
    data: { full_name: ownerName },
    redirectTo: Deno.env.get('APP_INVITE_REDIRECT_URL') ?? undefined,
  });
  if (inviteError || !invitation.user) {
    await admin.from('school_public_sites').delete().eq('school_id', school.id);
    await admin.from('schools').delete().eq('id', school.id);
    return json(req, 400, { error: inviteError?.message ?? 'Administrator invitation could not be sent.' });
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
    return json(req, 500, { error: 'School was created but initial setup was incomplete. Review the school record before retrying.', school_id: school.id });
  }

  await admin.from('audit_logs').insert({
    school_id: school.id,
    actor_user_id: authData.user.id,
    action: 'register_school',
    entity_type: 'school',
    entity_id: school.id,
    details: { school_name: name, administrator_email: ownerEmail },
  });

  return json(req, 201, { school, administrator_invited: true, message: 'School created and its first administrator invited.' });
});
