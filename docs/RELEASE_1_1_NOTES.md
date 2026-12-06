# SchoolOS Release 1.1 — Release Notes

## Added

- Canonical public entry routes: `/`, `/login`, `/platform/login`, `/results`, `/demo`, and `/s/<school-slug>`.
- Platform Super Admin-specific authentication screen. The route verifies that the authenticated user belongs to `public.platform_admins`.
- Database-backed platform settings for public name, tagline, logo, favicon URL, primary/accent colours, homepage content, support contacts, announcement and maintenance notice.
- Platform logo uploads through the public `platform-branding` storage bucket.
- School Central Admin Website & Media library for logos, homepage hero images, homepage features, section images and facilities.
- Optional section assignment is loaded dynamically from the selected school's active section records.
- Media publish/unpublish and delete actions. Published school logo/hero records update the public website fields.
- Public school homepage gallery for approved media assets.
- Cloudflare Pages SPA routing file and detailed Git-based `pages.dev` hosting guide.

## Database update

Apply `20261206_release_1_1_branding_media.sql` after `20261205_initial_schema.sql`. It adds `platform_settings`, `school_media_assets`, RLS policies and the `school-media` / `platform-branding` storage buckets.

## Security notes

- Platform branding and school-media buckets contain public assets. Do not store private student documents in them.
- A draft media metadata record is hidden from the site's published gallery, but the file remains public by URL while stored in the public bucket.
- Platform settings are readable publicly to render the public homepage; write access is restricted to platform administrators.

## Validation

The TypeScript/TSX source was syntax-parsed. A complete npm dependency install and production build did not complete in the packaging environment, and the new SQL migration has not been applied to a live Supabase project. See `SETUP_GUIDE.md` and `PRODUCTION_CHECKLIST.md` before launch.


## Cloudflare compatibility correction

- Removed the Vercel-specific `vercel.json` and `.vercel` ignore entry.
- Added root `wrangler.toml` with `pages_build_output_dir = "./dist"`.
- Added Wrangler CLI as a development dependency and `npm run pages:deploy`.
- Clarified that the project must be deployed as Cloudflare Pages (static Vite app), not as a Worker requiring a Worker entry-point script.
- School profile no longer asks for logo or homepage image URLs; those assets are managed through Website & Media. Existing database columns remain for compatibility with the media manager.
- School public URLs remain path-based (`/s/{school-slug}`) on the shared Pages project. Wildcard tenant subdomains require a separately owned domain and hostname routing layer.


## Release 1.1.1 — Cloudflare deployment and profile cleanup

This patch keeps the SchoolOS product direction and branding unchanged. It corrects Cloudflare Pages project detection/configuration, removes the Vercel deployment file, and removes image URL fields from School Profile because the Website & Media library owns those assets. No database migration is required for this patch.
