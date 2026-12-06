# Gradual production roadmap

## Release 1 — Foundation (included in this starter)

- Multi-tenant school model and Platform Super Admin workspace.
- School registration and first central administrator invitation.
- Configurable sections, class levels, class groups, subjects, sessions and terms.
- School staff roles and role-aware dashboards.
- Teacher invitations/assignments, teacher-submitted student requests and central approval.
- Student records/enrolment, parent-child links and result PIN setup.
- Class attendance, subject attendance, CA1/CA2/exam capture and database score caps.
- Result publication controls, parent report cards, secure public result lookup and print styles.
- Editable school microsite, responsive UI and invitation password setup/recovery.

## Release 1.1 — Platform control, branding and pilot hardening (included in this package)

- Public platform homepage and dedicated sign-in routes for school users and Platform Super Admin.
- Platform-wide editable identity, colours, logo, favicon URL, homepage copy, announcement, support contacts and maintenance notice.
- School Central Admin media library for public school branding, homepage, feature, section and facility images, including optional section association.
- Cloudflare Pages SPA routing and free `pages.dev` Git-deployment setup guide.
- Remaining release gates: execute the migration and Edge Functions in a dedicated Supabase project; fix any project-specific issues.
- Perform role/tenant penetration tests and automated tests for every privileged database routine.
- Add end-to-end browser tests for school creation, invitation, onboarding, class allocation, attendance, scores, publication and PIN lookup.
- Add managed private storage for school logos, student photos (with consent controls), lesson materials and report attachments.
- Improve teacher bulk score entry with CSV import/export, autosave safeguards and draft/final status.
- Add report comments, principal remarks, promotion decisions and configurable result-sheet templates.
- Add parent account linking and recovery workflows for cases where a parent email changes or multiple guardians are involved.
- Add reliable email delivery templates and optional notification preferences.
- Add data import templates for schools moving from spreadsheets or legacy systems.
- Add dedicated section-branded portal entry routes (for example Nursery, Basic and Upper Basic) with a remembered section context for authorised staff and families.

## Release 2 — Whole-school operations

- Admissions applications, applicant review, acceptance and conversion to student records.
- Fee schedules, invoices, receipts, payment reconciliation and bursar workflows.
- Timetable, periods, class teacher timetable and subject-period attendance.
- Homework, assignments, class notes, file attachments, quizzes and learning materials.
- Communication centre for staff, parents and school notices.
- Configurable grading, competency tracking and preschool developmental observations.
- Broader analytics, printable class registers, transcript exports and management reports.

## Release 3 — Scale and international readiness

- Installable Progressive Web App and offline-first attendance capture with safe sync/conflict handling.
- Multi-language UI and localisation for grading, dates, currencies and report formats.
- Advanced audit/monitoring, export APIs and integrations with approved education platforms.
- Performance testing, database indexing and capacity tuning using actual school usage data.
- Accessibility audit and formal operational service-level targets.

Each release should be tested with one pilot school, then expanded only after data integrity, permissions, usability and recovery procedures are verified.
