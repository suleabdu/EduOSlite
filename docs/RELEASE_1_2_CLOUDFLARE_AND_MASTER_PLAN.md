# SchoolOS 1.2 — Cloudflare compatibility and EduOS transition

Date: 6 December 2026

## Changes in this compatibility patch

- Removed `vercel.json` and the stale `.vercel/` ignore entry.
- Added `wrangler.jsonc` specifically for a Cloudflare Pages static site (`pages_build_output_dir: ./dist`). This is not a Worker entrypoint.
- Added a locally pinned Wrangler CLI dependency and Pages scripts (`cf:pages:dev`, `cf:pages:deploy`).
- Added `.nvmrc` for Node 22.16.0 and declared Node >=22.12.0.
- Kept Cloudflare Pages SPA fallback in `public/_redirects`.
- Removed school logo and homepage hero-image URL fields from School Profile. School logo and homepage imagery are managed by Website & Media; profile saving no longer overwrites media-managed URL columns.
- Added the production master-plan crosswalk in `docs/MASTER_PLAN_MAPPING.md`.

## Cloudflare import clarification

This application is a Vite static frontend. To create the Git-connected Pages project, choose the **Pages** workflow under Workers & Pages, then **Connect to Git**. Configure build command `npm run build` and output directory `dist`. A Git-integrated Cloudflare Pages Vite build does not require Wrangler detection. The included Wrangler file and CLI are for Pages-specific local runtime/deployment commands. Do not run `wrangler deploy` as if this project were a Worker; use `wrangler pages deploy dist`.

If the Cloudflare UI says it is looking for a Worker/Wrangler entrypoint, the Workers import/build flow was selected instead of the Pages static-site flow.

## Validation status

- Source package content inspected and targeted edits applied.
- `vercel.json` removed; no Vercel deployment file remains.
- TypeScript compiler/build was not completed in this environment because the npm dependency install timed out before creating `node_modules`.
- No Cloudflare account/repository deployment was performed.
- No Supabase migration or live security test was performed.

Run `npm install`, `npm run typecheck`, `npm run build`, then `npm run cf:pages:dev` locally before importing the repository.
