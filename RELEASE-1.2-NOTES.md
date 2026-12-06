# SchoolOS Release 1.2 — Academic Operations Hardening

**Version:** 1.2.0  
**Deployment target:** Cloudflare Pages  
**Database migration:** `supabase/migrations/20261206_release_1_2_academic_hardening.sql`

## What changed

### 1. Subject offerings and individual subject enrolments

- Added `class_subjects` to define which subjects are offered by a classroom in an academic session.
- Added `subject_enrollments` as the authoritative student-by-subject roster.
- Existing subject-teacher allocations are backfilled as compulsory class offerings, and existing active class students are enrolled into those offerings.
- Newly enrolled students automatically receive compulsory subjects.
- Optional subjects can be assigned to selected students from the School Central Admin's **Subject enrolments** workspace.
- When a student is transferred to another class or session, old subject links are cleared; compulsory subjects are applied for the destination class and optional subjects must be selected again.

### 2. Teacher assignment validation

Database triggers now check that the classroom belongs to the selected school, the assignment session matches that classroom, the teacher has an active teacher membership, class-teacher allocations have no subject, subject-teacher allocations select an active subject, and no second class teacher is allocated to the same classroom/session.

Class teacher and subject teacher assignments remain separate. One person may be the class teacher of one class and subject teacher in multiple classes.

### 3. Results and attendance enforcement

- The score trigger checks that the student has an active enrolment in the subject and that the assessment scheme matches the student's class level and term.
- Score entry is restricted in the teacher UI to the active subject roster.
- Subject attendance is limited to students on that subject roster. The general class register remains the class teacher's responsibility.
- Student and class-enrolment read policies now follow the same boundary: class teachers can see their full class, while subject teachers see only learners actively enrolled in one of their allocated subjects.
- Result publication checks that the scheme has CA1, CA2 and EXAM components whose active weights total exactly 100%, and that every active student-subject enrolment has all three components recorded. School Central Admin and Principal accounts can also insert score corrections, with the acting account recorded in the audit fields.
- Existing parent and public result retrieval continues to rely on published reports; unpublished results remain unavailable through the public lookup flow.

### 4. CSV imports

- School Central Admin/Principal can import student lists using the **Bulk student import** screen.
- Required columns: `first_name`, `last_name`. Dates are validated as `YYYY-MM-DD`, future dates and unsupported gender values are rejected, and duplicate admission numbers are reported.
- Optional columns: `other_names`, `gender`, `date_of_birth` (`YYYY-MM-DD`), `admission_number`.
- Preview validates up to 500 rows without writes. Commit revalidates each row, generates a SchoolOS student ID, creates the student and enrols them in the selected class. Each row returns a status/message. Guardian data is not included in this release.
- Teachers can download a subject-roster score CSV template and import `student_id,score` values into the current score grid. Values must be reviewed and saved from the grid; uploading a CSV does not silently publish or commit scores.

### 5. Academic reporting

Academic reports are available to School Central Admin, Director, Principal and Vice Principal, and can be filtered by term and class and include student average/rank, subject enrolment/completion, grade, attendance rates, class average, subject averages and publication status. Larger record sets are fetched in pages, and the student summary can be exported as CSV. Report generation does not alter scores or publish results.

## Apply the database migration

Run the migrations in the following order in a dedicated Supabase project:

1. `supabase/migrations/20261205_initial_schema.sql`
2. `supabase/migrations/20261206_release_1_1_branding_media.sql`
3. `supabase/migrations/20261206_release_1_2_academic_hardening.sql`

Run each migration completely and verify success before applying the next. The Release 1.2 frontend will report missing-table/function errors until the third migration has been applied.

## Deploy the frontend

```bash
npm install
npm run build
npx wrangler pages deploy dist
```

For Cloudflare Pages Git integration use build command `npm run build` and output directory `dist`. Keep Supabase service-role credentials out of frontend environment variables.

## Important rollout checks

1. Verify that the schema, functions, triggers, grants and RLS policies from the third migration exist.
2. Test with separate School Central Admin, Principal, Vice Principal, Class Teacher, Subject Teacher, Parent and public visitor accounts.
3. Confirm class teacher can save only the class register and subject teacher can save only assigned subject attendance and scores.
4. Check optional-subject students are the only students displayed in the subject score/attendance pages.
5. Transfer a test student and confirm old subject enrolments are cleared and compulsory destination subjects are added.
6. Validate import preview, duplicate admission numbers, invalid dates/genders, row-level errors and commit behaviour.
7. Confirm publication fails for missing CA1/CA2/EXAM marks or assessment weights not totalling 100%, then succeeds when complete.
8. Confirm parent and public result lookup still shows only published results.

## Validation caveat for this delivered build

The source and archive can be checked locally, but this release is not marked production-verified until dependencies install and the Vite build passes, the SQL migration is applied successfully to your Supabase project, and the role/security workflow tests above pass. Do not use real pupil records before those checks are complete.
