# SchoolOS Release 1.3.1 — TypeScript build fixes

This is a corrective patch on top of SchoolOS Release 1.3. It does not add database functionality and does not require a Supabase migration.

## Corrections

- Normalizes the `schools` relationship returned by PostgREST to a single school object (or `null`) before exposing role memberships to the application.
- Removes unsafe membership casts in `App.tsx`; the API helper now returns `RoleMembership[]`.
- Uses `PromiseLike` for Supabase PostgREST query builders passed to save and paginated-query helpers. Supabase query builders are thenable, but are not native JavaScript `Promise` instances.
- Captures a non-null Supabase client before nested asynchronous callbacks in the assessment-scheme loader and academic report generator.
- Adds explicit Vite `ImportMeta.env` declarations for `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY`.

## Files updated

- `src/App.tsx`
- `src/components/AcademicToolsPage.tsx`
- `src/lib/api.ts`
- `src/vite-env.d.ts` (new)
- `package.json` (version 1.3.1)

## Migration and deployment

No new SQL migration is required. Retain and apply the Release 1.1, 1.2 and 1.3 migrations in the order shown in the setup guide for a fresh database. After extracting this release, install dependencies and run `npm run build`. Configure the existing Cloudflare Pages environment variables as before.

## Verification limitation

The TypeScript errors in the supplied report have been addressed in source. A fresh dependency install was attempted in this environment but timed out, so a complete local dependency-backed `npm run build` could not be run here. Run the build after `npm install` in your development environment and share any remaining compiler output if it reports further errors.
