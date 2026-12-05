import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';
import { corsHeaders } from '../_shared/cors.ts';

const json = (req: Request, status: number, body: unknown) => new Response(JSON.stringify(body), {
  status,
  headers: { ...corsHeaders(req), 'Content-Type': 'application/json' },
});
const roles = new Set(['school_admin', 'director', 'principal', 'vice_principal', 'teacher', 'parent']);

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

  let body: Record<string, unknown>;
  try { body = await req.json(); } catch { return json(req, 400, { error: 'Invalid request body.' }); }
  const schoolId = String(body.school_id ?? '');
  const fullName = String(body.full_name ?? '').trim();
  const email = String(body.email ?? '').trim().toLowerCase();
  const role = String(body.role ?? '');
  const phone = String(body.phone ?? '').trim();
  const studentIds = Array.isArray(body.student_ids) ? body.student_ids.map(String) : [];
  if (!schoolId || fullName.length < 2 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || !roles.has(role)) {
    return json(req, 400, { error: 'Provide a valid school, name, email and school role.' });
  }

  const { data: platformAdmin } = await admin.from('platform_admins').select('user_id').eq('user_id', authData.user.id).maybeSingle();
  const { data: schoolAdmin } = await admin.from('school_memberships').select('role')
    .eq('school_id', schoolId).eq('user_id', authData.user.id).eq('role', 'school_admin').eq('status', 'active').maybeSingle();
  const { data: vicePrincipal } = await admin.from('school_memberships').select('role')
    .eq('school_id', schoolId).eq('user_id', authData.user.id).eq('role', 'vice_principal').eq('status', 'active').maybeSingle();
  const permitted = Boolean(platformAdmin || schoolAdmin || (vicePrincipal && role === 'teacher'));
  if (!permitted) return json(req, 403, { error: 'Only school administrators can invite school users. Vice Principals may invite teachers only.' });

  const { data: school } = await admin.from('schools').select('id,status').eq('id', schoolId).maybeSingle();
  if (!school || school.status === 'suspended') return json(req, 404, { error: 'School not found or suspended.' });

  if (role === 'parent' && studentIds.length) {
    const { data: validStudents, error: studentCheckError } = await admin.from('students')
      .select('id').eq('school_id', schoolId).in('id', studentIds);
    if (studentCheckError || (validStudents ?? []).length !== studentIds.length) {
      return json(req, 400, { error: 'One or more selected students do not belong to this school.' });
    }
  }

  const { data: invitation, error: inviteError } = await admin.auth.admin.inviteUserByEmail(email, {
    data: { full_name: fullName, phone },
    redirectTo: Deno.env.get('APP_INVITE_REDIRECT_URL') ?? undefined,
  });
  if (inviteError || !invitation.user) return json(req, 400, { error: inviteError?.message ?? 'Invitation could not be sent.' });

  const { error: profileError } = await admin.from('profiles').upsert({
    id: invitation.user.id, full_name: fullName, email, phone: phone || null,
  }, { onConflict: 'id' });
  if (profileError) return json(req, 500, { error: 'Account was invited, but the profile could not be saved.' });

  const { error: membershipError } = await admin.from('school_memberships').upsert({
    school_id: schoolId, user_id: invitation.user.id, role, status: 'active',
  }, { onConflict: 'school_id,user_id,role' });
  if (membershipError) return json(req, 500, { error: 'Account was invited, but the school role could not be assigned.' });

  if (role === 'parent' && studentIds.length) {
    const links = studentIds.map((studentId) => ({ school_id: schoolId, parent_user_id: invitation.user.id, student_id: studentId, relationship: 'Parent', status: 'active' }));
    const { error: linkError } = await admin.from('parent_student_links').upsert(links, { onConflict: 'school_id,parent_user_id,student_id' });
    if (linkError) return json(req, 500, { error: 'Parent account was invited, but child linking needs to be completed by the school administrator.' });
  }

  await admin.from('audit_logs').insert({ school_id: schoolId, actor_user_id: authData.user.id, action: 'invite_member', entity_type: 'school_membership', entity_id: invitation.user.id, details: { email, role } });
  return json(req, 201, { user_id: invitation.user.id, email, role, message: 'Invitation sent and school role assigned.' });
});
