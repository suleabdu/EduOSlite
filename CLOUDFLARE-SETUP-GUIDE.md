# SchoolOS Release 1.3 — Installation, Section Portals and Cloudflare Hosting Guide

This guide installs the SchoolOS frontend, connects Supabase, enables platform identity, school media management, Release 1.2 academic operations and Release 1.3 section portals, and publishes the app on a free Cloudflare Pages `*.pages.dev` address.

> **Important:** This is a starter release. Complete the installation with test accounts and fictional student records first. The source has not been independently security-certified, and the database migration / Edge Functions must be exercised in your own Supabase project before real school data is entered.

## 1. What is included in Releases 1.1 and 1.2

- Public platform homepage at `/`.
- General staff/parent sign-in at `/login`.
- Dedicated Platform Super Admin sign-in at `/platform/login`.
- Public student result lookup at `/results`.
- Demo workspace selection at `/demo`.
- School microsite route at `/s/<school-slug>`.
- Authenticated application routes under `/app/...`.
- Platform-wide editable name, tagline, logo, favicon URL, colours, homepage text, announcement, support contact details, footer and maintenance notice.
- School Central Admin media library for logo, homepage hero, feature, section and facility images.
- Optional academic-section association for section images. Section options are loaded from that school's database; the list is not hardcoded.
- Upload, preview, publish/unpublish and delete for institutional images.
- Cloudflare Pages deployment files and SPA routing support.
- Class subject offerings and per-student subject enrolments, including optional/elective combinations.
- Teacher assignment validation: class/session consistency, active teacher membership, valid subject allocation and one class teacher per classroom/session.
- Subject-roster-aware score entry and subject attendance; class attendance remains a separate class-teacher register.
- Result publication validation for every active student-subject combination, including CA1, CA2 and EXAM, with assessment weights totalling 100%.
- CSV student import with preview and row validation (maximum 500 students per batch), plus a teacher score CSV template/import workflow.
- Academic reports with student averages/ranking, subject coverage, attendance, publication state and CSV export.

## 2. Prerequisites

You need:

1. A Windows, macOS or Linux computer.
2. Node.js 20 or later (Node.js 22 LTS is a good choice) and npm.
3. Visual Studio Code or another code editor.
4. A GitHub account (free account is sufficient for a private repository, subject to GitHub's current plan terms).
5. A Cloudflare account.
6. A Supabase account and a new, dedicated SchoolOS project.

The public frontend can be served on Cloudflare Pages using the free `project-name.pages.dev` subdomain. This is a Cloudflare-provided subdomain; you do not need to purchase a domain name. Supabase has separate usage limits and may incur costs as the school grows. “Free hosting domain” does not mean the entire database, email, backups, support or production operation is guaranteed to be free.

## 3. Extract the project and run it locally

1. Download `SchoolOS-Cloudflare-Release-1.2.zip` and extract it.
2. Open the extracted `school-os` folder in Visual Studio Code.
3. Open a terminal in that folder.
4. Install the dependencies and start Vite:

```bash
npm install
npm run dev
```

5. Open the local URL printed by Vite, normally `http://localhost:5173`.
6. Check the public homepage, `/login`, `/platform/login`, `/results` and `/demo`.
7. Select **Explore demo portals** to inspect the sample dashboards. Demo changes are not persisted.

If dependencies fail to install, confirm that Node and npm are installed correctly, then retry. Do not upload real learner information to demo mode.

## 4. Create and configure Supabase

### 4.1 Create a dedicated project

1. Sign in to [Supabase](https://supabase.com/).
2. Create a new project specifically for SchoolOS.
3. Choose a strong database password and store it in a password manager.
4. Wait until the project is ready.
5. Open **SQL Editor**.

Do not apply the SchoolOS schema over another live application database. Use a fresh project so the initial migration does not interfere with existing tables or policies.

### 4.2 Apply the migrations in order

Run these files in the SQL Editor, one at a time, and in this exact order:

1. `supabase/migrations/20261205_initial_schema.sql`
2. `supabase/migrations/20261206_release_1_1_branding_media.sql`
3. `supabase/migrations/20261206_release_1_2_academic_hardening.sql`
4. `supabase/migrations/20261206_release_1_3_section_portals.sql`
5. `supabase/migrations/20261206_school_creation_service_role_grants.sql` — apply this additional backend-permissions hotfix after the existing migrations if using Release 1.3.5.

Wait for each query to finish successfully before running the next. If any migration reports an error, stop and resolve it rather than manually recreating only some tables or policies. The Release 1.3 migration creates the early-years development observation store and its database access policies.

The second migration adds platform settings and the school media library. The third migration adds class-subject offerings, student-subject enrolments, academic validation and Release 1.2 RLS rules. The fourth migration adds the early-years development observation table and role-aware read/write policies. Apply all four migrations in order; do not skip the third or fourth migration when enabling Releases 1.2 and 1.3.

**Release 1.3 section-portal check:** After applying the fourth migration, sign in with separate School Central Admin, class-teacher, subject-teacher and parent test accounts. Confirm that teachers see only assigned class groups, parents see only linked children, and parents cannot read draft development observations. In a Nursery/early-years class, record a draft observation as the class teacher, publish it as an authorised school leader, and verify that only the linked parent can then read it. The observation feature is intentionally limited to early-years section names recognised by the migration (Nursery, Pre-Nursery, Early Years, Early Childhood, Kindergarten or Reception).

### 4.3 Set frontend environment variables

In Supabase, open the project's API settings and copy:

- Project URL.
- Public publishable key (or legacy `anon` key).

In the project root, copy `.env.example` to `.env` and set:

```dotenv
VITE_SUPABASE_URL=https://YOUR_PROJECT_REF.supabase.co
VITE_SUPABASE_ANON_KEY=YOUR_PUBLIC_PUBLISHABLE_OR_ANON_KEY
```

Keep the `.env` file private and out of Git. The repository `.gitignore` already excludes `.env*` while retaining `.env.example`.

**Never** put the Supabase `service_role` key in a `VITE_` variable, browser code, GitHub repository or a file served to visitors. The service-role key bypasses Row Level Security and must remain in trusted server-side configuration. The frontend uses only the public key.

### 4.4 Bootstrap the first Platform Super Admin

There is no public Platform Super Admin registration form by design.

1. In Supabase, open **Authentication → Users**.
2. Create the first trusted administrator account using an email you control.
3. Copy that user's exact Auth UUID.
4. In SQL Editor, run this statement after replacing the placeholder:

```sql
insert into public.platform_admins (user_id)
values ('YOUR_AUTH_USER_UUID');
```

5. Open the local application and use `/platform/login` to sign in.
6. Confirm the Platform Super Admin dashboard opens and the **Platform settings** navigation item is visible.

Protect this account with a unique password and MFA wherever available. Do not share the platform administrator credentials with school personnel.

## Release 1.3.2 authentication hotfix

Apply `supabase/migrations/20261206_release_1_3_2_auth_permissions.sql` after the Release 1.3 migration. This explicitly grants the authenticated role the read privileges needed by account-context lookups while preserving Row Level Security. Platform Super Admin accounts are checked first and do not require a school membership. See `RELEASE-1.3.2-AUTH-HOTFIX.md` for the verification SQL and deployment steps.

## 5. Academic operations after migration

After all three migrations succeed, sign in as the School Central Admin or Principal and complete this sequence for each active academic session:

1. Confirm the school has current sessions, terms, sections, grade levels, classes and active subjects.
2. Open **Class & subjects** and allocate each teacher. Assign one class teacher to each class, then create separate subject-teacher assignments. The class-teacher assignment does not replace subject assignments.
3. Open **Subject enrolments**. The migration backfills class subject offerings from existing subject-teacher assignments and initially treats those legacy offerings as compulsory. Add any new compulsory subjects; active class students are enrolled automatically. Add electives as optional offerings, then select only the students who take each optional subject.
4. When a student is transferred to another class/session, the prior subject enrolments are cleared and compulsory subjects for the destination class are added automatically. Re-select optional subjects for the new class.
5. Open **Assessment setup** and confirm active CA1, CA2 and EXAM components have the intended maximum scores and weights totalling 100% for each level and term.
6. Teachers use **Results** to enter subject scores. The score grid is limited to students actively enrolled in that subject. The CSV template contains the current subject roster; imported values are loaded into the grid and still require the teacher to review and save them.
7. Teachers use **Attendance** for subject-period attendance. Only the assigned class teacher may save the class register; subject attendance is limited to the active subject roster.
8. Open **Bulk student import** to upload a CSV. Validate and review the row-level preview before committing. The RPC revalidates on commit and imports up to 500 rows in one batch. Imported students receive generated IDs and an active enrolment in the selected class.
9. Use **Academic reports** to review the term/class summary and export the CSV. Principals/School Central Admins then use **Publish results**. Publication is rejected until the active assessment scheme totals 100% and every active student has CA1, CA2 and EXAM scores in each subject in which that student is enrolled.

**CSV import columns:** `first_name` and `last_name` are required. `other_names`, `gender`, `date_of_birth` (`YYYY-MM-DD`) and `admission_number` are optional. Do not include passwords, PINs or sensitive medical information in the import file. Guardian/parent data is not imported by this release.

## 6. Deploy the Supabase Edge Functions

Install/use the Supabase CLI from the project directory. The commands below use `npx` so a global CLI installation is not required:

```bash
npx supabase login
npx supabase link --project-ref YOUR_PROJECT_REF
npx supabase functions deploy create-school
npx supabase functions deploy invite-member
npx supabase functions deploy lookup-student-results
```

The project reference is the identifier in the Supabase project URL, not the entire URL.

After Cloudflare assigns the live host address in Section 7, return to the terminal and configure the trusted origin and invitation redirect. Substitute your actual Pages hostname:

```bash
npx supabase secrets set APP_ALLOWED_ORIGINS=https://YOUR-PROJECT.pages.dev
npx supabase secrets set APP_INVITE_REDIRECT_URL=https://YOUR-PROJECT.pages.dev/
```

For local testing, the Edge Function code has localhost handling when no explicit production origin is configured. In production, use the exact trusted origin and avoid wildcard CORS origins. Do not add a trailing slash to `APP_ALLOWED_ORIGINS`; the invitation redirect example includes a trailing slash.

## 7. Configure Supabase Authentication URLs and email

After the Cloudflare URL is known:

1. In Supabase, open **Authentication → URL Configuration**.
2. Set **Site URL** to `https://YOUR-PROJECT.pages.dev`.
3. Add the following Redirect URLs (adjust if the application is hosted at a different path):

```text
https://YOUR-PROJECT.pages.dev/**
http://localhost:5173/**
```

4. Review the invitation and password-recovery email templates.
5. Configure a reliable SMTP provider before sending real invitations. Test invitation links, password setup and password recovery from a separate email account.

The platform login is restricted by checking the account against the `platform_admins` table. Staff and parents use `/login`; only authorised Platform Super Admin accounts should use `/platform/login`.

## 8. Publish on Cloudflare Pages using the free `pages.dev` address

### Why Cloudflare Pages

This starter is a Vite-generated static frontend. It is configured for **Cloudflare Pages**, not Vercel. The repository includes `wrangler.toml`, the Wrangler CLI dependency, `public/_redirects`, and a `pages:deploy` script. Cloudflare Pages can build it from a GitHub repository and assign a free project subdomain such as `https://schoolos-campus.pages.dev`. Git integration can build and deploy automatically whenever the production branch is updated. Cloudflare's current Free Pages limits include 500 builds per month, one concurrent build and a 20-minute build timeout; confirm current plan limits before relying on them for school operations. Static hosting, Supabase database/auth/storage and email are separate services with separate limits and terms.

Cloudflare's current Git integration documentation also points new Git-connected applications toward Workers Builds. Pages Git integration remains documented and is the specific static-site workflow used in this guide for a `pages.dev` address. In the dashboard, follow the **Continue to Pages** / Pages Git-integration path; do not accidentally choose Direct Upload if you intend to keep automatic Git deployments.

Official references:

- [Cloudflare Pages Git integration](https://developers.cloudflare.com/pages/get-started/git-integration/)
- [Cloudflare Pages build configuration](https://developers.cloudflare.com/pages/configuration/build-configuration/)
- [Cloudflare Pages SPA serving behaviour](https://developers.cloudflare.com/pages/configuration/serving-pages/)
- [Cloudflare Pages plan limits](https://developers.cloudflare.com/pages/platform/limits/)

### 8.1 Cloudflare configuration files (important)

The project root must contain all of these files:

- `package.json` — includes the `wrangler` development dependency and `pages:deploy` script.
- `wrangler.toml` — identifies the Cloudflare Pages output directory as `./dist`.
- `public/_redirects` — rewrites client-side routes to `/index.html`.
- `vite.config.ts` — builds the React application into `dist/`.

There is intentionally **no `vercel.json`**. Do not import this project as a Vercel project. In Cloudflare, choose the **Pages** deployment path for a static Vite site. If the dashboard is asking for a Worker entry point or reports that Wrangler is missing, it is likely using the Workers/Worker-first flow rather than the Pages static-site flow. The Wrangler configuration is included to make the project recognisable to Wrangler and to support CLI Pages deployment; it does not turn this SPA into a Worker with a JavaScript entry point.

Install and verify the CLI locally:

```bash
npm install
npx wrangler --version
npm run build
```

For manual deployment after authenticating Wrangler:

```bash
npx wrangler login
npx wrangler pages deploy dist --project-name=schoolos-campus
```

Create the Pages project in the Cloudflare dashboard first, or use the exact project name selected there. For Git-based automatic deployments, continue using the Git integration steps below.

### 8.2 Put the source in a GitHub repository

1. Create a new GitHub repository, preferably **Private**.
2. Give it a name such as `schoolos-platform`.
3. Open a terminal in the extracted `school-os` project folder.
4. Initialise Git and push the source (if this folder is not already a Git repository):

```bash
git init
git add .
git commit -m "SchoolOS Release 1.3"
git branch -M main
git remote add origin https://github.com/YOUR-GITHUB-USERNAME/schoolos-platform.git
git push -u origin main
```

If `git init` reports an existing repository, do not initialise it again; check `git remote -v` and add or correct the `origin` remote only as needed.

Before pushing, verify `.env` is not staged. Only `.env.example` with placeholder values should be committed. Never commit service keys, database passwords, student data or real invitation credentials.

### 8.3 Create a Cloudflare Pages project

1. Sign in to [Cloudflare Dashboard](https://dash.cloudflare.com/).
2. Open **Workers & Pages**.
3. Choose **Create application**. If prompted, choose the Pages workflow / **Continue to Pages**.
4. Select **Connect to Git** or **Import an existing Git repository**.
5. Authorise Cloudflare to access the GitHub account/repository.
6. Select the `schoolos-platform` repository and begin setup.
7. Enter the deployment settings below:

| Cloudflare setting | Value |
|---|---|
| Project name | `schoolos-campus` (or another available name) |
| Production branch | `main` |
| Framework preset | `Vite` if offered; otherwise `None` / custom |
| Root directory | `/` or leave blank |
| Build command | `npm run build` |
| Build output directory | `dist` |
| Node version environment variable | `NODE_VERSION` = `22` |
| `VITE_SUPABASE_URL` | Your Supabase project URL |
| `VITE_SUPABASE_ANON_KEY` | Your public publishable/anon key |

The repository root is where `package.json` lives. If you have placed the project inside a monorepo subfolder, set the root directory to that subfolder instead.

Add the two Vite variables in the Cloudflare build environment settings for **Production** and **Preview** if you intend to use preview deployments with the same Supabase test project. Keep the service-role key out of Cloudflare's frontend build variables.

8. Select **Save and Deploy**.
9. Watch the build log. A successful build should run `npm run build` and publish the contents of `dist/`.
10. When deployment finishes, Cloudflare displays a URL in this form:

```text
https://YOUR-PROJECT-NAME.pages.dev
```

Cloudflare project names must be globally available within the Pages namespace. If `schoolos-campus` is taken, try a distinct slug such as `schoolos-campus-app`, `schoolos-learning-hub` or `schoolos-ng`.

**Choose Git integration at the start.** Cloudflare documents that a Git-integrated Pages project cannot later be switched to Direct Upload. Git integration is preferable here because each push to `main` can trigger a new production deployment, while other branches can be used for preview deployments.

### 8.4 Verify direct routes and refresh behaviour

Open these URLs directly in a new browser tab (replace the host with the actual assigned subdomain):

```text
https://YOUR-PROJECT.pages.dev/
https://YOUR-PROJECT.pages.dev/login
https://YOUR-PROJECT.pages.dev/platform/login
https://YOUR-PROJECT.pages.dev/results
https://YOUR-PROJECT.pages.dev/demo
https://YOUR-PROJECT.pages.dev/s/YOUR-SCHOOL-SLUG
```

The included `public/_redirects` file provides a rewrite to `index.html`, and Cloudflare Pages also falls back to the root `index.html` for an SPA route when no static asset or top-level `404.html` matches. Do not add a top-level `404.html` unless you intentionally change that behaviour. Always test refresh on `/login`, `/platform/login`, `/results` and a school slug route after the first deployment.

### 8.5 Update Supabase with the final Pages hostname

Do this after Cloudflare has generated the actual `.pages.dev` hostname:

1. Update the Supabase **Site URL** and **Redirect URLs** as described in Section 6.
2. Run the `APP_ALLOWED_ORIGINS` and `APP_INVITE_REDIRECT_URL` secret commands from Section 5 with the actual hostname.
3. Test login, invitations, password setup and reset emails from the deployed website.
4. Confirm that the Supabase project and Cloudflare project are both set to the same production configuration.

If you later rename the Pages project or move to a custom domain, repeat these URL and Edge Function secret updates.

### 8.6 Future updates

With Git integration enabled:

1. Make changes locally.
2. Test with `npm run build`.
3. Commit and push to the connected production branch:

```bash
git add .
git commit -m "Describe the update"
git push origin main
```

4. Cloudflare runs the build and publishes a new production deployment if it succeeds.
5. Check the deployment logs and test the public site after deployment.

For significant updates, work on a separate branch first and test its preview deployment before merging into `main`.

## 9. Configure the platform identity

Sign in at `/platform/login` as the Platform Super Admin and open **Platform settings**.

You can configure:

- Platform name and tagline.
- Support email and phone number.
- Platform logo upload or image URL.
- Primary and accent colours.
- Favicon URL.
- Homepage eyebrow, main title, highlighted title and description.
- Public announcement banner.
- Footer message.
- Maintenance notice.

Save the settings. The platform homepage, sign-in experience and authenticated application branding read these values from the `platform_settings` database record. Refresh the public page to see changes that were saved during the current admin session.

Use a publicly reachable HTTPS image URL for the favicon. Keep branding assets non-sensitive and appropriately licensed.

## 10. Configure school identity and media

Sign in as the School Central Admin and open **Website & media**.

### Upload an image

1. Choose a category: **School logo**, **Homepage hero / banner**, **Homepage feature image**, **Academic section image**, or **Facilities gallery**.
2. If the category is **Academic section image**, optionally choose a school section. The options come from that school's active sections in the database. Choose **No section association** for a general image.
3. Enter an image title and useful alt text.
4. Choose whether to publish immediately.
5. Upload JPG, PNG or WebP, up to 8 MB per file. Logo and hero categories accept one file per upload action; other categories can accept multiple files.
6. Use the media library to publish, unpublish or delete assets.

A published logo or hero image is also written to the corresponding public school website field. General feature, section and facility images appear in the public school's media gallery.

### Public image-storage warning

The `school-media` bucket is public so published school websites can render images without an authenticated session. **Unpublishing an image hides it from the website's gallery, but its storage URL may still be accessible to anyone who has that URL.** Therefore:

- Upload only approved public school branding, building, facilities and event images.
- Do not upload confidential student records, IDs, medical information, application forms or private documents.
- Do not upload identifiable children's photographs unless the school has completed the required approval, parental/guardian consent and privacy review.
- Use a separate private storage bucket and signed-URL access model for sensitive student documents in a later implementation phase.

## 11. Configure a pilot school

After the Platform Super Admin registers a school and the first School Central Admin accepts the invitation:

1. Complete the school name, contact details, motto, background and admissions information in the School profile. Manage the school logo and homepage/section imagery only through **Website & Media**; do not enter logo or homepage image URLs in the School profile.
2. Create sections and levels as database records. An example matching the requested structure is:
   - Pre-Nursery → Pre-Nursery
   - Nursery → Nursery 1, Nursery 2
   - Primary → Basic 1–5
   - Junior Secondary → Basic 7–9
   - Senior Secondary → Upper Basic 1–3
3. Create streams/class groups such as Basic 4A and Basic 4B.
4. Create an academic session, terms and mark the active ones.
5. Create subjects and configure assessment components and score caps.
6. Invite Director, Principal, Vice Principals, teachers and parents.
7. Assign one class teacher per class responsibility and separate subject-teacher assignments per subject/class combination.
8. Have the class teacher submit new student registrations; the authorised school administrator approves them before enrolment.
9. Open **Subject enrolments**. Legacy subject-teacher allocations are backfilled as compulsory offerings; add optional offerings where required and select only the students who take each optional subject.
10. Test student CSV preview and import, teacher subject-roster score entry, academic report export, attendance, CA1, CA2, exams, result review, publication and parent/result portal access using fictional records.

## 12. Production test checklist

Before using real school data, test at least the following:

- A Platform Super Admin can sign in at `/platform/login`; an ordinary school user is denied platform-admin access.
- Staff and parents can sign in at `/login` and only see the school roles assigned to them.
- A user from School A cannot read or edit School B's data.
- The Platform Super Admin can save and reload platform branding.
- The School Central Admin can upload a logo, hero, feature, section and facility image.
- Section image choices are drawn from the current school's actual section records.
- A school's administrators cannot upload into or delete another school's storage folder.
- Public visitors can see only approved/published media in the public website gallery.
- The team understands that public bucket URLs can still be opened even for draft metadata records.
- Direct routes load on refresh after Cloudflare deployment.
- Email invitation and password recovery links return to the deployed hostname.
- A teacher without an active teacher membership cannot be newly assigned; invalid class/session and subject allocations are rejected.
- A class cannot receive two different class teachers for the same academic session; class-teacher and subject-teacher responsibilities remain independent.
- Legacy compulsory subjects are backfilled; new compulsory offerings enrol the active class roster; optional subjects include only explicitly selected students.
- Transferring a student clears the previous subject roster and assigns compulsory subjects at the destination; optional subjects must be selected again.
- A subject teacher can view and save marks/subject attendance only for students on that subject roster; the class register is available only to the assigned class teacher and authorised academic managers.
- CSV student import validates before committing, rejects duplicate admission numbers and invalid dates/genders, and reports row-level results; use a throwaway test class.
- Teacher score CSV imports only populate the current subject roster and do not save or publish until reviewed and saved.
- Academic reports match the selected term/session/class, show completion and attendance metrics, and export CSV.
- Publication fails for missing student-subject CA1/CA2/EXAM marks or assessment weights not totalling 100%, and succeeds only after the gaps are corrected.
- Parent and public result lookup continue to expose published results only.
- Database backup and restoration are tested before live records are entered.

Also review the included `docs/PRODUCTION_CHECKLIST.md` before launching.

## 13. Troubleshooting

| Problem | What to check |
|---|---|
| Cloudflare build fails | Check build log, Node version, `npm install`, `npm run build`, root directory and `dist` output. Confirm this is a Pages project, not a Worker entry-point project. |
| Blank page after deployment | Confirm Cloudflare variables begin with `VITE_`, redeploy after changing them, and inspect browser console. |
| `/login` or `/results` returns 404 | Confirm `public/_redirects` is included in the deployed output and no root `404.html` disables SPA fallback. |
| Sign-in returns a redirect URL error | Correct Supabase Site URL and Redirect URLs for the exact `pages.dev` hostname. |
| Invitations fail | Check SMTP, Auth email templates, Supabase URL allowlist, `APP_ALLOWED_ORIGINS` and `APP_INVITE_REDIRECT_URL`. |
| Platform settings cannot save | Confirm the Release 1.1 migration ran and the signed-in user exists in `public.platform_admins`. |
| School image upload is denied | Confirm the Release 1.1 migration ran, the user has `school_admin` role for that school and the storage path starts with the exact school UUID. |
| Section list is empty | Create and activate school sections first, then refresh the media page. |
| Image does not show publicly | Check `is_published`, `school_public_sites.published`, logo/hero URL update, bucket URL and browser network tab. |
| Subject enrolment or score screens report a missing table/function | Confirm the Release 1.2 and Release 1.3 migrations ran successfully after the initial and branding/media migrations. |
| A subject score grid is empty | Confirm the student is actively enrolled in the selected class and subject, that the teacher has an active assignment, and that the class/session/term are aligned. |
| Result publication is rejected | Review missing subject enrolments, CA1/CA2/EXAM records and the active assessment weights for the class level and term. |

## 14. Cost and operational notes

- Cloudflare Pages provides a free `*.pages.dev` hostname and a Free plan with quotas; check the official current limits before launch. The official documentation currently lists 500 builds per month, one concurrent build and a 20-minute build timeout for Free Pages.
- Cloudflare Pages static hosting is only the frontend host. Supabase database, authentication, storage, Edge Functions, email delivery, backups, analytics and support are separate services and each has its own quotas or charges.
- A free hosting plan is suitable for a pilot and development, but it is not a promise of production-grade uptime, managed backups, support response or unlimited database use.
- The `pages.dev` subdomain is a hosted project address, not a custom domain registered in each school's name. **A new school does not automatically receive `schoolslug.schoolos-campus.pages.dev`.** Cloudflare assigns one project hostname to the Pages project. In this release, each school's public website uses a path such as `https://schoolos-campus.pages.dev/s/greenfieldacademy`.
- If you later own a domain such as `schoolos.com`, you can provide school-specific hostnames such as `greenfieldacademy.schoolos.com` using a wildcard DNS record, a Cloudflare Worker/custom hostname routing layer, and a database mapping from hostname to school. That requires the domain to be on Cloudflare and additional routing/domain verification work. Do not promise wildcard school subdomains under `pages.dev`; that namespace is controlled by Cloudflare and is not available for arbitrary tenant subdomains.
- Cloudflare's dashboard and product documentation can change. Follow the current dashboard labels and official documentation links above.

## 15. Repository map

```text
src/
  App.tsx
  styles.css
  lib/
supabase/
  migrations/
    20261205_initial_schema.sql
    20261206_release_1_1_branding_media.sql
    20261206_release_1_2_academic_hardening.sql
    20261206_release_1_3_section_portals.sql
  functions/
public/
  _redirects
  schoolos-mark.svg
docs/
  SETUP_GUIDE.md
  PRODUCTION_CHECKLIST.md
  ROADMAP.md
```

## 16. Validation status of this delivered package

The TypeScript/TSX syntax-transpilation check passed for this source snapshot. A full dependency installation and production Vite build did not complete in the build environment, so a successful production build is not claimed. The SQL migration has not been executed against a Supabase database and the role/security acceptance tests below remain required before production use.

## 17. School subdomains: what is and is not automatic

The current SchoolOS release does **not** create a separate subdomain for each school. All schools share one Cloudflare Pages deployment and each public school site is addressed by its database slug:

```text
https://YOUR-PAGES-PROJECT.pages.dev/s/greenfieldacademy
https://YOUR-PAGES-PROJECT.pages.dev/s/evergreen-school
```

Cloudflare assigns one `*.pages.dev` hostname to a Pages project. You cannot create arbitrary tenant subdomains beneath that provider-owned hostname, so `greenfieldacademy.schoolos-campus.pages.dev` is not a supported automatic tenant URL.

For the branded format `greenfieldacademy.schoolos.com`, first own and add `schoolos.com` to Cloudflare. Then implement all of the following in a later domain-routing phase:

1. A wildcard DNS record / hostname route for `*.schoolos.com`.
2. A Cloudflare Worker or equivalent edge router that reads the request hostname and resolves the school slug.
3. A verified `school_domains` table mapping each hostname to exactly one school.
4. Platform-admin controls to reserve, verify, activate and suspend school hostnames.
5. Tenant-safe routing and canonical URL handling, including login, result lookup and school public pages.
6. Supabase Auth redirect allowlists and invitation redirect logic that support the approved school hostnames.

Until that phase is implemented, use `/s/{school-slug}`. Do not advertise individual school subdomains as already provisioned.
