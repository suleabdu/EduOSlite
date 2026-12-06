# SchoolOS production development sequence

The platform is being developed in the following order. Features from later phases should not be described as shipped until they are implemented and verified.

## Release 1.1 — Platform identity and school branding (completed in the source package)

- Platform settings and public landing page.
- Dedicated school-user and Platform Super Admin login routes.
- School logo and homepage media uploads through the school media library.
- Image categorisation, section association, preview, publish/unpublish and delete.
- Cloudflare Pages routing and deployment configuration.

## Release 1.2 — Academic operations hardening (completed source package; deployment verification pending)

- Independent class-subject offerings and per-student subject enrolment for optional/elective combinations.
- Teacher assignment validation for teacher membership, session/class consistency, subject validity and unique class-teacher allocation.
- Automatic enrolment in compulsory subjects, including backfill for existing classes, and transfer handling.
- Subject-roster-based result entry and subject attendance, with class attendance kept as a distinct class-teacher register.
- Result publication checks for exact CA1, CA2 and EXAM completion across each student's actual subject combination and assessment weights totalling 100%.
- Bulk student CSV import with preview, row-level validation and controlled commit (up to 500 rows per batch).
- Teacher score CSV template/import into the score grid, with manual review and save.
- Academic reports for student averages/rankings, subject coverage, attendance, publication status and CSV export.

**Release 1.2 verification gate:** apply the migration in a dedicated Supabase project, validate role/RLS behaviour with separate test accounts, test class transfers and optional-subject combinations, verify partial/invalid CSV imports, then test result publication and public/parent lookup. Do not put real student data into the system until these checks pass.

## Release 1.3 — Section-specific portals (implemented in this source package; deployment verification pending)

- Role-aware section portal entry points for School Central Admin, Director, Principal, Vice Principal, Teacher and Parent.
- Section and grade-level dashboards loaded dynamically from each school's own configuration; no fixed section/class list is embedded in the application.
- Teacher portal visibility is scoped to allocated class groups and database-enforced student access; parent views are restricted to actively linked children.
- Section-aware workspace labels and shortcuts connect users to the existing attendance, student, subject, result and reporting workflows.
- Early-years formative development observations with developmental domains, progress ratings, teacher drafts and authorised publication to linked parent accounts.
- New `development_observations` table with RLS policies for class teachers, authorised school leaders and linked parents; parents can read published observations only.

**Release 1.3 scope boundary:** This is the first section-portal layer, not a complete age-specific LMS. Nursery observations are implemented; specialist nursery curriculum planning, multimedia learning activities, student self-service accounts, dedicated Basic/Upper Basic subject dashboards, and section-specific timetable/homework modules remain future enhancements in Release 2 or later. Apply the Release 1.3 migration and test all role boundaries before using real learner records.

## Release 2 — Whole-school management

- Admissions applications, applicant review, acceptance and conversion to student records.
- Fee schedules, invoices, receipts, payment reconciliation and bursar workflows.
- Timetables, periods and subject-period schedules.
- Homework, assignments, learning resources, quizzes and attachments.
- Announcements and parent/staff notification preferences.

## Release 3 — Global readiness

- Offline-first/PWA support with safe sync and conflict handling.
- Multilingual interfaces and localisation for grading, dates and currencies.
- Accessibility improvements and advanced reporting.
- Approved integrations, export APIs, monitoring and operational audit tools.
- Performance/load testing, indexing and capacity tuning with real usage profiles.

Each release should be piloted with fictional/test records first, then one consenting school, and expanded only after data integrity, access control, usability and recovery procedures are verified.
