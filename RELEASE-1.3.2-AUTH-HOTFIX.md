# SchoolOS Release 1.3.2 — Authentication and RLS hotfix

## Why this patch exists

The deployed application reported Supabase HTTP 403 responses during platform sign-in. The previous account-context loader queried the profile, school memberships and platform-admin record concurrently. Any denied query rejected the entire `Promise.all`, so the app did not navigate to the workspace. The Platform Super Admin does not need a school-membership lookup.

## Source changes

- Public platform-settings lookup is now non-blocking and catches failures. The default SchoolOS branding remains usable if the optional settings row cannot be read.
- Account context now checks the platform-admin role first.
- Platform Super Admin accounts skip the `school_memberships` query.
- A non-admin account attempting `/platform/login` is signed out and shown a clear authorisation message.
- Login errors are caught and displayed, and the submit button's busy state is reset in `finally`.
- Login no longer starts a second concurrent account-context load; the global Supabase auth listener handles the authenticated session.

## Database migration

Apply `supabase/migrations/20261206_release_1_3_2_auth_permissions.sql` in the Supabase SQL Editor after Releases 1.1, 1.2 and 1.3.

The migration explicitly grants SELECT on `platform_admins`, `profiles`, `school_memberships` and `schools` to the `authenticated` role, plus read access to `platform_settings` for `anon` and `authenticated`. Existing Row Level Security policies remain enabled and continue to restrict row visibility. These grants do not make school or student records public.

## Verify the Platform Super Admin account

In Supabase → Authentication → Users, confirm the exact account exists. Then run this read-only check in SQL Editor, replacing the email:

```sql
select u.id, u.email, (pa.user_id is not null) as is_platform_admin
from auth.users u
left join public.platform_admins pa on pa.user_id = u.id
where lower(u.email) = lower('YOUR_ADMIN_EMAIL');
```

If the account exists but `is_platform_admin` is false, grant the role deliberately using the returned UUID:

```sql
insert into public.platform_admins (user_id)
values ('THE_AUTH_USER_UUID')
on conflict (user_id) do nothing;
```

Only do this for an account controlled by the platform owner. Never expose platform-admin promotion in public signup.

## Deployment

1. Apply the migration above in Supabase SQL Editor.
2. Deploy the updated project to Cloudflare Pages with `npm run build` and `npx wrangler pages deploy dist --project-name=school-os --branch=main`, or push the changes to the connected deployment branch if Git integration is configured.
3. Open `https://school-os-316.pages.dev/platform/login` directly.
4. Sign in with the Auth account that is present in `public.platform_admins`.
5. Confirm the Platform workspace opens and the Registered schools / Platform settings navigation appears.

## Validation notes

The patch was reviewed against the Release 1.3.1 source and the migration is additive. The production build must be rerun in the user's Cloudflare or local environment after applying the patch; this package does not claim that a new live build or Supabase migration has already been executed.
