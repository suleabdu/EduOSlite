# SchoolOS Release 1.3 — Section-specific Portals

**Release:** 1.3.0  
**Hosting:** Cloudflare Pages  
**Database migration:** `supabase/migrations/20261206_release_1_3_section_portals.sql`

## What is included

### Role-aware section portals

- New Section Portals navigation for School Central Admin, Director, Principal, Vice Principal, Teacher and Parent.
- Dynamic sections, grade levels and classes are read from each school's database configuration.
- School leaders see the school's configured academic structure.
- Teachers see class groups connected to their own assignments. The underlying student and enrolment visibility remains enforced by the Release 1.2 RLS policies.
- Parents see only class groups in which their actively linked children have active enrolments. Parent student records remain protected by existing RLS policies.
- Section dashboards include learner/class/level summaries, class rosters and role-appropriate shortcuts into existing academic workflows.
- No section names or class lists are hardcoded as a school's live academic structure.

### Early-years development observations

- Nursery/pre-nursery/early-years sections receive a development observation workspace.
- Observation domains include communication and language, physical development, social-emotional development, early literacy, early numeracy, creativity/exploration, independence/self-care and other.
- Progress ratings: Emerging, Developing, Secure and Exceeding.
- Class teachers and authorised academic leaders can create draft observations.
- School Central Admin, Principal and Vice Principal can publish observations to linked parent accounts.
- Parents can read published observations for actively linked children only.
- New `development_observations` table has database constraints, indexes and RLS policies.

## Migration order

Apply all four migrations to a fresh, dedicated Supabase project:

1. `20261205_initial_schema.sql`
2. `20261206_release_1_1_branding_media.sql`
3. `20261206_release_1_2_academic_hardening.sql`
4. `20261206_release_1_3_section_portals.sql`

No migration should be skipped. The Release 1.3 migration depends on the helper functions and academic tables established by Release 1.2.

## Important scope boundary

This release establishes the first section-aware portal layer and a formative early-years observation workflow. It does not yet include a complete nursery curriculum planner, multimedia early-learning activities, student self-service accounts, a dedicated Basic/Upper Basic subject timetable, or homework/assignment modules. Those remain future work.

## Verification status

The source archive is packaged and syntax-transpilation checks are run separately. A full dependency installation and production Vite build could not be completed in this environment because npm installation timed out. The new SQL migration has not been executed against a live Supabase project. Complete the Release 1.3 acceptance checks with fictional test accounts and records before production use.
