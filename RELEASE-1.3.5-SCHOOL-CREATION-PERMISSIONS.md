# SchoolOS Release 1.3.5 — Edge Function Database Permissions

## What changed

- Added a least-privilege SQL migration granting the server-only `service_role` the specific table privileges used by the existing `create-school` and `invite-member` Edge Functions.
- Kept `anon` and `authenticated` grants unchanged. No RLS policies were weakened or disabled, and no school data was made public.
- Updated `create-school` to prefer the current Supabase `SUPABASE_SECRET_KEYS` / `SUPABASE_PUBLISHABLE_KEYS` injected key maps while retaining legacy variable fallbacks.
- Added a guard so a publishable/anon key cannot accidentally be used for privileged school-creation writes.
- Improved error reporting for missing SQL privileges, duplicate school slugs and other insert failures.

## Required deployment order

1. Apply `supabase/migrations/20261206_school_creation_service_role_grants.sql` in the same Supabase project.
2. Deploy the updated Edge Function: `npx supabase functions deploy create-school --project-ref YOUR_PROJECT_REF`.
3. Retry school creation in the deployed SchoolOS Platform Admin portal.

The frontend does not need rebuilding for this backend/database-only correction. If replacing the complete package, the web build is `npm run build` and Cloudflare deployment is `npx wrangler pages deploy dist --project-name=school-os --branch=main`.

## Security boundary

The grants apply only to Supabase's server-side `service_role`. The `create-school` function continues to verify the caller's access token and checks the caller's `platform_admins` row before using the server client. Never place a secret/service-role key in a `VITE_` variable, frontend code, Cloudflare Pages public variables, Git, or client-side storage.
