# Production readiness checklist

This checklist is required before using SchoolOS with real student information.

## Infrastructure and deployment

- [ ] Create a dedicated Supabase project for this SchoolOS installation.
- [ ] Apply `20261205_initial_schema.sql`, `20261206_release_1_1_branding_media.sql`, `20261206_release_1_2_academic_hardening.sql` and `20261206_release_1_3_section_portals.sql` in that order to an empty project; verify tables, functions, indexes, grants, triggers and RLS policies.
- [ ] Bootstrap at least two trusted Platform Super Admins through controlled owner access; protect accounts with MFA.
- [ ] Deploy `create-school`, `invite-member` and `lookup-student-results` Edge Functions.
- [ ] Set `APP_ALLOWED_ORIGINS` to the exact production origins and set `APP_INVITE_REDIRECT_URL`.
- [ ] Configure Supabase Auth Site URL, Redirect URLs, invite email template, password recovery template and SMTP provider.
- [ ] Set frontend environment variables and confirm no service-role secret is present in built JavaScript, source maps or hosting variables exposed to the client.
- [ ] Configure SPA fallback for `/s/<slug>`, `/login`, `/platform/login` and `/results`; verify direct refresh on the deployed Cloudflare Pages hostname.
- [ ] Test platform settings writes, dynamic logo/theme/favicon and homepage announcements.
- [ ] Test school media storage policies with two test schools, including section-scoped uploads, publish/unpublish, deletion and draft URL access.
- [ ] Confirm the selected hosting and database plans permit the intended institutional/commercial use.

## Tenant and role isolation

- [ ] Create two test schools with different school administrators.
- [ ] Verify School A cannot view or alter School B's students, staff, class lists, results, website settings, resources or audit records.
- [ ] Verify platform admin can register/activate/suspend schools but cannot accidentally expose student data through public queries.
- [ ] Verify central admin, director, principal, vice principal, teacher and parent permissions against the role matrix.
- [ ] Verify teacher access is limited to allocated classes/subjects.
- [ ] Verify only the assigned class teacher or authorised school leaders can edit class attendance; subject attendance is limited to the assigned subject teacher or authorised leaders.
- [ ] Verify teacher registration requests remain pending until a permitted reviewer approves them.
- [ ] Verify parents can only access linked children and published reports.
- [ ] Verify section portals show only assigned class groups for teachers and only linked children for parents.
- [ ] Verify early-years observation writes are restricted to Nursery/Pre-Nursery/Early Years/Kindergarten/Reception classes.
- [ ] Verify class teachers can create draft observations, authorised school academic leaders can publish them, and linked parents can read them only after publication.
- [ ] Verify an unrelated parent, a subject-only teacher and a user from another school cannot read or modify those observations.
- [ ] Verify anonymous users can only read a published school microsite and use the constrained result-lookup function.

## Academic correctness

- [ ] Configure real school sections, levels, classes, sessions, terms, subjects and teacher allocations.
- [ ] Confirm a teacher without an active teacher membership cannot be assigned, class/session mismatches are rejected, subject allocations reference active school subjects, and one classroom/session cannot have two different class teachers.
- [ ] Confirm class-teacher and subject-teacher responsibilities remain separate; one teacher may hold both types of assignment across different classes/subjects.
- [ ] Confirm existing assignments are backfilled as compulsory class subject offerings, new compulsory offerings auto-enrol active students, and optional offerings only enrol selected learners.
- [ ] Transfer a test student within and across academic sessions; confirm old subject enrolments clear and compulsory subjects are applied for the destination class.
- [ ] Test setting a new active session and active term, including the transition to a new session.
- [ ] Test CA1, CA2 and exam component maximum scores and percentage weights.
- [ ] Confirm an over-cap score is rejected by the database even if a browser request is manipulated.
- [ ] Confirm subject teachers can only load, enter and save scores/subject attendance for the actual active subject roster; confirm class attendance is limited to the class teacher and authorised academic leaders.
- [ ] Test student CSV import preview, duplicate admission checks, invalid date/gender rejection, row-level statuses and up to 500-row commit behaviour.
- [ ] Test the teacher subject score template/import: wrong student IDs and out-of-cap values must not enter the score grid; imported values must still be reviewed and saved manually.
- [ ] Test academic reports against manually calculated sample records, including elective subject counts, incomplete results, attendance and CSV export.
- [ ] Confirm result publication is rejected unless assessment weights total exactly 100% and every active student-subject enrolment has CA1, CA2 and EXAM records.
- [ ] Test attendance on mobile, including absent, present, late and any school-specific policy.
- [ ] Test result calculations, grade bands, remarks, print layout and parent portal visibility against manually calculated sample results.
- [ ] Test result PIN creation, reset, incorrect PIN attempt throttling and old-term published result lookup. Verify the edge gateway forwarding header used for client-address hashing and add WAF/rate limiting.
- [ ] Confirm class/term results remain hidden until an authorised user publishes them.

## Privacy, child safety and security

- [ ] Complete a data inventory and identify the lawful basis for each category of personal data.
- [ ] Publish a clear privacy notice describing what student/parent/staff data is collected, why, how long it is kept and who receives it.
- [ ] Obtain parental/guardian consent where required and verify the school's process for handling children's data.
- [ ] Collect only the information required for school administration and learning.
- [ ] Restrict public student/staff highlights and image use to appropriately approved content.
- [ ] Define record correction, access, export, retention and deletion procedures.
- [ ] Review Supabase RLS and Edge Function logic with an independent security reviewer.
- [ ] Test common abuse paths: IDOR, role escalation, tenant-ID substitution, request replay, PIN brute force, weak passwords and email enumeration.
- [ ] Configure MFA for privileged users and agree an access removal/offboarding process.
- [ ] Set up audit-log review and alerting for privileged operations, repeated failed result lookups and unexpected account changes.
- [ ] Confirm database backups, point-in-time recovery availability, retention settings and a tested restoration procedure.
- [ ] Review contractual and data-processing terms for hosting, email, storage and other subprocessors.

## Usability and operations

- [ ] Test on low-cost Android phones, narrow screens, tablets and desktop browsers.
- [ ] Test keyboard navigation, labels, contrast, screen reader basics and language/number formatting.
- [ ] Test printing on common A4 printers and mobile print workflows.
- [ ] Test slow connections, expired sessions, failed requests, duplicate submissions and accidental browser refresh.
- [ ] Prepare school onboarding, staff training, parent communication and support contacts.
- [ ] Agree term closing, result correction, promotion, transfer and student exit procedures.

## Known gaps in this starter

- Full end-to-end and load testing have not yet been run.
- The Release 1.2 and Release 1.3 migrations have not yet been executed against a live Supabase database; run all four migrations in order in a dedicated test project first.
- Full private document/image upload workflows, advanced admissions workflow, finance/fees, timetable, SMS/WhatsApp notifications, offline PWA support and advanced exports are not part of this first release.
- Release 1.1 includes a managed public school media library. Private document upload/storage and student image consent-management workflows remain future work.
- Legal and school-policy review is required before real child/student data is loaded.
