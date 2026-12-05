# Platform Super Admin bootstrap

Create the first trusted user in Supabase Authentication, copy that user's UUID, then run:

```sql
insert into public.platform_admins (user_id)
values ('YOUR_AUTH_USER_UUID');
```

Do not expose a public endpoint for promoting users to `platform_admin`. Keep the bootstrap account under the platform owner's control and enable MFA where available.
