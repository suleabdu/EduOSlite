# SchoolOS Release 1.3.3 — School Creation Hotfix

## Fixes
- Corrects the HTML slug validation pattern. The previous `[a-z0-9-]+` character class is rejected by browsers using the newer `v` regular-expression mode. The replacement pattern allows lowercase alphanumeric segments separated by single hyphens.
- Displays the JSON error returned by the `create-school` Edge Function instead of only the generic Supabase SDK message.
- Verifies the caller's `platform_admins` row using the authenticated user's JWT before using the service-role client for protected school creation operations.
- Distinguishes a missing Platform Super Admin row (403) from a database permission/migration problem (500), with actionable error codes and Edge Function logs.
- Allows the exact production Cloudflare Pages origin `https://school-os-316.pages.dev` for Edge Function CORS. Additional origins remain configurable using `APP_ALLOWED_ORIGINS`.

## No database migration
This patch does not add or alter database objects. It depends on the existing Release 1.3 schema and the Release 1.3.2 authentication grants/policies.

## Deploy
1. Copy the affected files into the existing app.
2. Run `npm run build`.
3. Deploy the Pages app: `npx wrangler pages deploy dist --project-name=school-os --branch=main`.
4. Deploy the updated function to the linked Supabase project: `npx supabase functions deploy create-school --project-ref rlsiythhlyjvlfmxkzmr`.
5. Test school registration once with a new slug and administrator email.

## Bootstrap verification
If the function now reports `PLATFORM_ADMIN_REQUIRED`, confirm the signed-in email exists in `auth.users` and that the same UUID exists in `public.platform_admins`. Add only a trusted platform owner to that table. Do not expose an endpoint that promotes arbitrary accounts.

## CORS
The current production origin is allowed in the function source. For a custom domain, configure the Supabase function secret `APP_ALLOWED_ORIGINS` as a comma-separated exact-origin list (no trailing slash), then redeploy the function. Do not allow all `*.pages.dev` origins.
