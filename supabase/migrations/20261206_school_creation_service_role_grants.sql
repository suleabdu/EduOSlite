-- SchoolOS Release 1.3.5: least-privilege table grants for server-side Edge Functions.
-- Apply after all existing SchoolOS migrations in the same Supabase project.
-- These grants are only for service_role. They do not grant additional access to
-- anon/authenticated users, do not disable RLS, and do not alter any RLS policy.

GRANT USAGE ON SCHEMA public TO service_role;

-- create-school: create the tenant, return it to the function, and roll it back
-- if public-site or invitation initialisation fails.
GRANT SELECT, INSERT, DELETE ON TABLE public.schools TO service_role;
GRANT INSERT, DELETE ON TABLE public.school_public_sites TO service_role;

-- create-school and invite-member: profile creation/upsert and membership setup.
GRANT SELECT, INSERT, UPDATE ON TABLE public.profiles TO service_role;
GRANT SELECT, INSERT, UPDATE ON TABLE public.school_memberships TO service_role;

-- create-school initial grading scale and audit event.
GRANT INSERT ON TABLE public.grade_bands TO service_role;
GRANT INSERT ON TABLE public.audit_logs TO service_role;

-- invite-member: permission checks and optional parent-to-student linking.
GRANT SELECT ON TABLE public.platform_admins TO service_role;
GRANT SELECT ON TABLE public.students TO service_role;
GRANT SELECT, INSERT, UPDATE ON TABLE public.parent_student_links TO service_role;

-- Verification: every expression below should return true.
SELECT
  has_schema_privilege('service_role', 'public', 'USAGE') AS service_role_can_use_public_schema,
  has_table_privilege('service_role', 'public.schools', 'INSERT') AS can_insert_school,
  has_table_privilege('service_role', 'public.schools', 'SELECT') AS can_return_school_row,
  has_table_privilege('service_role', 'public.school_public_sites', 'INSERT') AS can_create_school_site,
  has_table_privilege('service_role', 'public.profiles', 'INSERT') AS can_create_profile,
  has_table_privilege('service_role', 'public.school_memberships', 'INSERT') AS can_create_membership,
  has_table_privilege('service_role', 'public.grade_bands', 'INSERT') AS can_create_grade_bands,
  has_table_privilege('service_role', 'public.audit_logs', 'INSERT') AS can_write_audit_log,
  has_table_privilege('service_role', 'public.platform_admins', 'SELECT') AS can_check_platform_admin,
  has_table_privilege('service_role', 'public.students', 'SELECT') AS can_validate_parent_student_links,
  has_table_privilege('service_role', 'public.parent_student_links', 'INSERT') AS can_link_parent_to_student;
