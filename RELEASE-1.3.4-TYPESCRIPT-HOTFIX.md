# SchoolOS Release 1.3.4 — TypeScript hotfix

## Fix

- Replaced `.then(...).catch(...)` on a Supabase PostgREST query builder with an async IIFE and `try/catch`.
- Supabase query builders implement `PromiseLike`; their `.then()` return type is not guaranteed to expose `.catch()`. This resolves the TypeScript error `Property 'catch' does not exist on type 'PromiseLike<void>'` in `src/App.tsx`.
- Updated `wrangler.toml` project name from `schoolos` to the confirmed Cloudflare Pages project name `school-os`, so the configuration is consistent with the deployed project.

## Deployment

No database migration is required for this TypeScript/configuration correction.

Run:

```powershell
npm run build
npx wrangler pages deploy dist --project-name=school-os --branch=main
```

The build and deployment commands must be run from the SchoolOS project root. This release has not been deployed to the user's Cloudflare account from this environment.
