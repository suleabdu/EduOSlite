# SchoolOS 1.3.3 — School Creation Hotfix

## Changes
- Replaces the invalid school-slug HTML pattern. The old `[a-z0-9-]+` expression is rejected by browsers that compile HTML `pattern` attributes using the newer regular-expression `v` flag. The new pattern permits lowercase alphanumeric segments separated by single hyphens.
- Displays the JSON error returned by the `create-school` Edge Function, rather than only the generic Supabase SDK message.
- Checks the caller's own `platform_admins` row with the signed-in user's JWT before performing privileged actions.
- Separates a missing platform-admin assignment (403) from an RLS/grant/migration lookup error (500) and writes useful diagnostic details to the Edge Function logs.
- Allows the exact SchoolOS production origin `https://school-os-316.pages.dev` in Edge Function CORS. Other origins must be added explicitly with `APP_ALLOWED_ORIGINS`.

## No database migration
No new database objects are introduced. This patch expects the existing Release 1.3 schema and the Release 1.3.2 authentication migration to be applied.

## Apply the frontend patch
Copy the patch's `school-os/src/App.tsx` into your local application at `C:\Backup\EduOSLMS\EduLite\src\App.tsx` and replace the existing file.

## Deploy the frontend
From the `EduLite` PowerShell folder:

```powershell
npm run build
npx wrangler pages deploy dist --project-name=school-os --branch=main
```

## Deploy the Edge Function
The `create-school` function runs on Supabase, not Cloudflare Pages. Deploy the two updated function files to the Supabase project used by the application:

```powershell
npx supabase login
npx supabase functions deploy create-school --project-ref rlsiythhlyjvlfmxkzmr
```

If `npx supabase` cannot find or download the CLI, install the Supabase CLI using the official Supabase instructions, then run the same `functions deploy` command. The project reference above is taken from the Supabase URL visible in the supplied browser error; confirm it matches the project selected in your Supabase dashboard before deployment.

## Confirm the Platform Super Admin assignment
In Supabase SQL Editor, replace the email and run:

```sql
select
  u.id,
  u.email,
  (pa.user_id is not null) as is_platform_admin
from auth.users u
left join public.platform_admins pa on pa.user_id = u.id
where lower(u.email) = lower('YOUR_PLATFORM_ADMIN_EMAIL');
```

The result must show `is_platform_admin = true`. If it is false, add only the trusted platform owner's Auth UUID:

```sql
insert into public.platform_admins (user_id)
values ('YOUR_AUTH_USER_UUID')
on conflict (user_id) do nothing;
```

Then sign out of SchoolOS and sign in again at `/platform/login`.

## Test
Use a new school slug and a valid administrator email. The page will now display the actual Edge Function response. If it says `PLATFORM_ADMIN_REQUIRED`, the signed-in account is not in `public.platform_admins`. If it reports a `42501` or another lookup code, check the Release 1.3.2 grant/policy migration. For invitation errors, check Supabase Auth email/SMTP settings and the Edge Function logs.

Do not share service-role keys, access tokens, passwords or full authorization headers when sending logs.
