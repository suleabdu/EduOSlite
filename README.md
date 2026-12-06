# SchoolOS — Multi-school Management & Learning Platform

**Current package: Release 1.3.5 — School creation permissions hotfix (includes Releases 1.1–1.3).**

A mobile-first, multi-tenant school management system starter. One platform can host multiple schools. Each school configures its own academic sections, levels, class groups, subjects, sessions, terms, teachers, parents and students. Academic structures are database records, not constants in the application code.

> **Release status:** This is a runnable first-release codebase and interactive demo. The demo lets you inspect the dashboards and workflows without a backend. Live accounts, persisted school records, invitations, role enforcement and published results require a Supabase project and the deployment steps below. The database migration and Edge Functions have not yet been run against a live project or independently penetration-tested.

## Latest hotfix: Release 1.3.5

This patch adds the server-role SQL privileges required by the school-registration Edge Function and reads the current Supabase secret-key environment map with a legacy fallback. Apply `supabase/migrations/20261206_school_creation_service_role_grants.sql` and redeploy `create-school` before retrying school creation. See `RELEASE-1.3.5-SCHOOL-CREATION-PERMISSIONS.md`.

## What's included

- **Release 1.2 academic operations:** class subject offerings, per-student subject enrolments for optional combinations, teacher assignment validation, subject-specific score and attendance controls, controlled bulk imports and academic reporting.
- **Release 1.3 section portals:** role-aware section dashboards for school leaders, teachers and parents; dynamically loaded school sections/levels; teacher and parent data scoping; and early-years development observations with controlled parent publication.
- **Result governance:** result publication checks CA1, CA2 and EXAM completeness for each student's actual subject list, with active assessment weights totalling exactly 100%.
- **Bulk tools:** CSV student import with a validation preview (up to 500 rows per batch), teacher score-sheet CSV import, downloadable templates and CSV academic report export.

- Public SchoolOS platform homepage at `/`, general sign-in at `/login`, Platform Super Admin sign-in at `/platform/login`, result lookup at `/results`, demo at `/demo`, and school microsites at `/s/<school-slug>`.
- Platform settings for name, tagline, logo, favicon URL, theme colours, homepage copy, announcements, support details, footer and maintenance notice.
- School Central Admin media library for logos, hero banners, feature images, optional section images and facilities; uploads are stored in school-scoped Supabase Storage paths.
- Platform Super Admin: register schools, view institutions and activate/suspend school access.
- School Central Admin: configure the school website, academic sections, grade levels, class groups, subjects, academic sessions, terms, grading bands and score schemes; invite staff/parents; review teacher-submitted student registrations; create/reset result PINs; publish results.
- Director and Principal workspaces for institutional oversight, class/student views, staff directory, academic performance and reports. Principal can publish/unpublish class results.
- Vice Principal workspace for teacher invitations and class/subject allocations.
- Teacher workspace for assigned classes and subjects, student roster, class attendance, subject attendance, student registration requests, teaching resources/notes, CA1, CA2 and examination scores.
- Score caps and assessment weights enforced in the database. Assessment components can be configured by term and grade level; publication requires the scheme to total 100%.
- Parent workspace for linked children and published term reports, with print support.
- Release 1.3 section portal workspaces for school leaders, teachers and parents, including section-specific summaries and shortcuts. Nursery/early-years sections include a formative development observation log with draft and controlled parent publication.
- Public result lookup using Student ID + PIN + class. PINs are stored as hashes; a public Edge Function hashes the forwarded client address and the database applies a per-student/client failed-attempt limit.
- School-by-school row-level security (RLS), invitation/password setup, password recovery and audit records.
- Mobile-first responsive layout and print-specific report styling.

## Technology

- React 19 + TypeScript + Vite
- Supabase Auth + PostgreSQL + Row Level Security + Edge Functions
- Lucide icons and custom responsive CSS

Tailwind is not required in this starter; the interface is styled in `src/styles.css`.

## 1. Run the interactive demo

Requirements: Node.js 20 or later and npm.

```bash
npm install
npm run dev
```

Open the local URL printed by Vite. Select **Explore demo portals** to preview the Platform Super Admin, School Central Admin, Director, Principal, Vice Principal, Teacher and Parent workspaces. Demo records are sample data and changes are not persisted.

## 2. Connect a Supabase project

Create a new Supabase project for this installation. Use a dedicated project for SchoolOS; do not apply this migration over an existing application's public schema because the migration recreates public-schema RLS policies.

### Database setup

1. Open the project's SQL Editor.
2. Run `supabase/migrations/20261205_initial_schema.sql`.
3. Run `supabase/migrations/20261206_release_1_1_branding_media.sql` after the initial migration.
4. Run `supabase/migrations/20261206_release_1_2_academic_hardening.sql` after the branding/media migration.
5. Run `supabase/migrations/20261206_release_1_3_section_portals.sql` after the academic hardening migration.
6. Confirm that all four migrations complete successfully and the tables/functions/policies appear in the database.
7. In Project Settings → API, copy the project URL and the **publishable/anon client key**.
8. Copy `.env.example` to `.env` and set:

```dotenv
VITE_SUPABASE_URL=https://YOUR_PROJECT.supabase.co
VITE_SUPABASE_ANON_KEY=YOUR_PUBLIC_ANON_OR_PUBLISHABLE_KEY
```

Never put a Supabase `service_role` key in a `VITE_` variable or browser code. The Edge Functions use the server-side service key supplied by the Supabase Edge Function runtime. The public `lookup-student-results` function has JWT verification disabled by design; it exposes only the narrow database lookup routine and never returns unpublished results or the stored PIN hash.

### Bootstrap the first Platform Super Admin

The first platform administrator is intentionally bootstrapped by an owner rather than exposed as a public sign-up option.

1. In Supabase Authentication → Users, create the first administrator account using an email you control.
2. Copy that user's UUID.
3. Run this in the SQL Editor, replacing the placeholder with the exact Auth user UUID:

```sql
insert into public.platform_admins (user_id)
values ('YOUR_AUTH_USER_UUID');
```

4. Sign in to SchoolOS with that account. The Platform Super Admin workspace should load.

Keep this account protected with a unique password and MFA where available. Do not share it with school staff.

## 3. Deploy the Edge Functions

Install the Supabase CLI, authenticate and link the project:

```bash
npx supabase login
npx supabase link --project-ref YOUR_PROJECT_REF
```

Deploy the school registration, member invitation and public result lookup functions:

```bash
npx supabase functions deploy create-school
npx supabase functions deploy invite-member
npx supabase functions deploy lookup-student-results
```

Configure the allowed browser origins and invitation redirect. Use your exact deployed origin, with no trailing slash; multiple origins can be comma-separated:

```bash
npx supabase secrets set APP_ALLOWED_ORIGINS=https://school.example.com
npx supabase secrets set APP_INVITE_REDIRECT_URL=https://school.example.com/
```

For local development, the CORS helper allows localhost origins when `APP_ALLOWED_ORIGINS` is unset. In production, set the exact trusted origin(s). Supabase provides `SUPABASE_URL`, `SUPABASE_ANON_KEY` and `SUPABASE_SERVICE_ROLE_KEY` to Edge Functions; do not copy the service key into the frontend.

In Supabase Authentication → URL Configuration, set the Site URL to the deployed app origin and add the deployed origin to Redirect URLs. Configure the email invite and password recovery templates/settings before sending real invitations.

## 4. Configure the first school

After signing in as Platform Super Admin:

1. Register a school and provide the first School Central Admin's name and email. The school is created as **pending**; activate it after checking the registration.
2. The central administrator follows the invitation email and creates a password.
3. In **Academic structure**, create school sections. A starting configuration matching the supplied brief is:
   - Pre-Nursery → Pre-Nursery
   - Nursery → Nursery 1, Nursery 2
   - Primary → Basic 1, Basic 2, Basic 3, Basic 4, Basic 5
   - Junior Secondary → Basic 7, Basic 8, Basic 9
   - Senior Secondary → Upper Basic 1, Upper Basic 2, Upper Basic 3
4. Create an academic session and its terms. Mark the active session and term using **Set current**.
5. Create class groups/streams under each level (for example, Basic 4A and Basic 4B).
6. Create the subject catalogue and grading bands. Configure CA1, CA2 and examination caps/weights for each applicable term and grade level. The three assessment weights must total 100% before results can be published.
7. Invite the Director, Principal, Vice Principals, teachers and parents. A Vice Principal may invite teachers; school administrators can invite the other school roles. Select the students linked to a parent at invitation time.
8. Allocate class teachers and subject teachers. A subject teacher can see the roster of a class for an assigned subject; the homeroom/class teacher controls the class attendance register.
9. Register students directly as a central administrator, or let a teacher submit a student registration request for approval. Teacher-submitted records are not enrolled until approved.
10. Enrol students into their class, set each student's result PIN and share the Student ID/PIN privately with the authorised parent/student.
11. Teachers record attendance and assessment marks. A teacher may save individual marks or selected/bulk entries. Scores cannot exceed the configured component maximum.
12. The Principal or Central Admin publishes the class/term results. Parents can then see linked children's published reports; students/parents can use the result portal with Student ID, PIN and class.

The system's data model supports independent school-specific sections and grade levels. Nursery, Basic and Upper Basic do not require separate application deployments. This release provides role-based portals within one school application; separate section-branded entry URLs and section-specific dashboard switching are a follow-up enhancement rather than three separately deployed applications.

## 5. Build and deploy the frontend

```bash
npm run build
npm run preview
```

The production bundle is written to `dist/`. Deploy that folder to a static host that permits the intended school/commercial use, and configure SPA fallback/rewrite so routes such as `/s/<slug>` return `index.html`.

Cloudflare Pages is the selected zero-cost starter host for this release and assigns a `*.pages.dev` project subdomain; see `docs/SETUP_GUIDE.md` for GitHub integration, build variables and Supabase redirect configuration. This repository is configured for Cloudflare Pages. It includes `wrangler.toml`, Wrangler CLI tooling, Pages SPA redirects and a `pages:deploy` script. Do not import it as a Vercel project; there is no Vercel configuration. A free development tier is not a promise that a live school service will remain free or meet production availability obligations.

## 6. Important security and operational notes

- All tenant-owned data is keyed by `school_id`; RLS policies are the database security boundary. Keep RLS enabled and test access with distinct school accounts before onboarding real learners.
- The browser only receives the public Supabase client key. The service-role credential stays inside Supabase Edge Functions.
- Do not use the public result portal PIN as the only protection for highly sensitive records. Distribute PINs securely, avoid predictable PINs, monitor failed attempts and define a PIN reset procedure. Verify that the deployed Supabase gateway supplies a trustworthy client-address forwarding header; add upstream WAF/rate limiting for production.
- Back up the database, test restoration, set an incident-response contact and decide retention/deletion rules before live use.
- Publish only school information and staff/student highlights approved for public display. Do not publish identifiable child images or personal details without the appropriate school approvals and legal basis.
- Review the Nigeria Data Protection Act 2023 and applicable education/child-protection requirements before processing real children's data. Obtain parental/guardian consent where required, publish a privacy notice, minimise collected information and restrict access to authorised personnel.
- The Release 1.1 school media library supports public institutional image uploads. The `school-media` bucket is public at the file URL level; draft metadata does not make a file private. Private student documents require a separate private-bucket implementation.

## Repository map

```text
src/
  App.tsx                 App pages, dashboards and workflows
  styles.css              Responsive and print styling
  lib/api.ts              Shared profile and membership helpers
  lib/demo.ts             Sample preview-only data
  lib/supabase.ts         Supabase client configuration
  lib/types.ts            Shared TypeScript models
  vite-env.d.ts           Vite environment variable declarations
supabase/
  migrations/             PostgreSQL schema, routines and RLS policies
    20261206_release_1_2_academic_hardening.sql
    20261206_release_1_3_section_portals.sql
  functions/              Server-side school registration, invitations and result lookup
  config.toml             Local Supabase function settings
RELEASE-1.3-NOTES.md       Release 1.3 feature and migration notes
docs/
  SETUP_GUIDE.md          Complete local, Supabase and Cloudflare Pages guide
  PRODUCTION_CHECKLIST.md Pre-launch security/operations checklist
  ROADMAP.md              Gradual implementation plan
.env.example              Frontend configuration template
```

## Validation note

A full dependency installation and production Vite build did not complete in the build environment because npm installation timed out, so a successful production build is not claimed. The Release 1.2 and 1.3 SQL migrations have not been executed against a Supabase database. Apply all four migrations in a dedicated test project and complete the role/security acceptance checklist before production use; do not enter real student data until those checks pass.

## Release 1.3.1 TypeScript patch

Release 1.3.1 corrects TypeScript issues involving Supabase relationship normalization, PostgREST thenable query types, nullable client narrowing and Vite environment declarations. No new database migration is required. See `RELEASE-1.3.1-TYPESCRIPT-FIXES.md`.
