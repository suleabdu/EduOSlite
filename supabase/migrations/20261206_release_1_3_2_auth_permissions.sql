-- SchoolOS Release 1.3.2: explicit privileges for authentication-context reads.
-- Apply after the Release 1.3 migration in the same Supabase project.
-- These grants do NOT bypass RLS: each table's existing row policies continue
-- to control which rows an authenticated user can read.

grant usage on schema public to anon, authenticated;

grant select on table
  public.platform_admins,
  public.profiles,
  public.school_memberships,
  public.schools
to authenticated;

-- Public homepage branding is read-only for visitors. The platform settings
-- migration already defines the corresponding public-read RLS policy; repeat
-- the grant here so this hotfix repairs projects with incomplete table grants.
grant select on table public.platform_settings to anon, authenticated;
