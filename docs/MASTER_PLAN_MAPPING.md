# EduOS Production Master Plan — Mapping from the SchoolOS Prototype

**Mapping version:** 1.0  
**Source of truth:** `production-master-plan.md`, version 1.1, dated 4 December 2026  
**Purpose:** Translate the approved EduOS master plan into a phased implementation backlog while identifying which SchoolOS prototype capabilities are useful as requirements references and which are not production-accepted.

## 1. Controlling decision

The approved master plan defines a **greenfield EduOS codebase**. Its baseline is an empty repository. Earlier SchoolOS/EduOS prototypes are requirements references only; their source code, schema, database records, demo tests and claims are not implementation dependencies and do not carry acceptance status into EduOS.

Therefore:

- Keep the SchoolOS Release 1.2 Cloudflare package as a preview/requirements-reference artifact only.
- Create a separate empty repository and working directory for EduOS, for example `C:\Projects\EduOS-Greenfield`.
- Do not copy SchoolOS `src/`, SQL migrations, Supabase data, build files or deployment files into the new EduOS repository.
- Reuse requirement ideas and validated user decisions only after traceability and field review.
- Use synthetic school, staff, guardian, student, score and attendance records until a school is authorised for a pilot.
- A capability is not accepted merely because a similarly named screen exists in the prototype.

## 2. Release map

| Release | Master-plan phases | Target outcome | Priority |
|---|---:|---|---|
| R0 | 00–03 | Approved baseline, reproducible greenfield repository, secure tenant/identity foundation, mobile PWA and offline protocol | Must pass before pilot features |
| R1 / V1.0 | 04–09 | Guided QR setup, canonical academic register, public homepage/admissions, assessment sheet, core MEL/alerts, verified published results for the first authorised school | First-school milestone |
| R2 | 10–12 | Staff geofence assurance, approved curriculum catalogue, calendar/timetable and automatically derived work plans | After first-school core |
| R3 | 13–17 | AI teaching support, student LMS/CBT, parent communications, advanced website/domain studio, optional finance and administration | Progressive modules |
| R4 | 18–20 | Commercial multi-school operations, government MEL/GIS/interoperability, advanced intelligence and enterprise assurance | Scale and institutional expansion |

## 3. Existing prototype capability crosswalk

The entries below describe observed feature overlap in the SchoolOS Release 1.1 prototype, not a claim that the corresponding EduOS requirements are complete or accepted.

| Existing SchoolOS prototype area | EduOS phase mapping | Prototype overlap | Production gap / required treatment |
|---|---|---|---|
| Public platform homepage, login and role workspaces | 01, 03 | Basic pages and role-oriented dashboards exist | Rebuild in the greenfield repo with accessible, mobile-first, localised UX, route contracts, MFA and verified authentication flows |
| Platform admin school registration and platform settings | 02, 04, 18 | Basic school registration and public platform configuration concepts exist | Implement tenant lifecycle, authorised owner bootstrap, secure invite lifecycle, QR provisioning, activation/suspension, revocation and audited support access |
| School profile and media library | 06, 16 | Basic public school page and school media upload concept exist | Rebuild media processing, image approvals, private documents, versioned content, preview/publish/rollback and correct storage privacy |
| Dynamic sections, levels, classes and subjects | 05 | School-specific database-driven structures exist in prototype | Rebuild with tenant-aware foreign keys, effective dates, arms/cohorts, versioned configuration and no fixed school labels in code |
| Class-teacher and subject-teacher assignments | 05, 07 | Separate assignment concepts exist | Implement effective-dated allocation validation and separate authoritative class roll from subject rosters/subject attendance |
| Teacher student-registration requests | 05 | Approval-gated request flow exists in prototype | Canonical enrolment transaction, atomic ID allocation, capacity/closure checks, idempotency and distribution to class/subject rosters |
| CA1, CA2, examination and result portal | 07, 09 | Basic score-entry and result workflows exist | Versioned assessment policies, offline drafts, conflict handling, immutable publication snapshots, independent reconciliation and secure parent/student access |
| Class attendance and subject attendance | 05, 07, 10 | Basic attendance records and UI concepts exist | Phase 07 must define the authoritative class roll; Results → Attendance is a read-only projection. Phase 10 may extend attendance assurance but must not replace pupil attendance with staff geolocation |
| Director/principal dashboards | 08, 20 | Basic dashboard cards and summaries exist | Task-driven MEL, denominators, due dates, freshness, drill-down, evidence, interventions, dispute/verification and non-punitive alerts |
| Parent dashboard | 09, 15 | Parent results concept exists | Verified guardian relationships, multiple children/schools, access revocation, preferences, safeguarding and notification channels |
| Public school URL using `/s/{slug}` | 06, 16 | Path-based school website route exists | Retain `/s/{slug}` for initial pilot. Add hostname routing only in Phase 16 after domain ownership, DNS, TLS, reserved-slug and tenant-host verification |
| Cloudflare Pages build files | 01, deployment runbooks | Prototype can be packaged for Pages static hosting | EduOS must recreate deployment config from the approved architecture and test it from a clean checkout; do not inherit prototype deployment as proof |
| Staff check-in/out and geofence | 05, 10 | Not implemented as a complete accepted workflow | Establish reviewable staff attendance baseline in Phase 05; geographic evidence is a later opt-in/approved Phase 10 feature |
| Curriculum, lesson plans and AI | 11–14 | Limited subject and lesson-note concepts only | Acquire authoritative curriculum sources/rights, version the catalogue, then build reviewed AI resources and the student learning experience |
| Finance and optional operations | 17 | Not implemented | Feature-flagged, independently reconciled financial ledger and optional modules; never block academic results |
| Government reporting / GIS | 19 | Not implemented | Jurisdictional authority, agreements, aggregate-first views, suppression and verified interoperability required |

## 4. Detailed phase implementation map

### R0 — Foundations

#### Phase 00 — Discovery, product baseline and governance

**Deliverables**
- Approved PRD/SRS outline and decision log.
- `docs/requirements.csv` with an owner, phase, dependency, acceptance test, evidence field and current status for every requirement.
- Actual pilot workflow and baseline measurement plan using synthetic examples.
- Role/permission matrix, data inventory, lawful-purpose and retention matrix, safeguarding/privacy risks, pilot candidate and approval record.
- Decision record for the Basic 6 mapping; do not invent a missing progression level.

**Gate:** Scope, role matrix, privacy risks and baseline are approved. No real student records before authorisation.

#### Phase 01 — Greenfield repository and developer setup

**Deliverables**
- Empty authorised repository initialised with Git.
- pnpm TypeScript workspace and modular monolith structure from the master plan.
- React/Vite portal and public web app with shared packages for UI, contracts, domain, sync, academic, MEL, onboarding and intelligence as needed.
- Strict TypeScript, lint/format, unit/integration/e2e tests, secret/dependency scanning and least-privilege CI.
- `AGENTS.md`, root README, `.env.example`, lockfile, changelog, docs index, ADR conventions, phase guides and evidence folders.
- Reproducible clean-checkout commands.

**Gate:** A clean clone installs, lints, typechecks, tests and builds; secrets are absent; evidence is recorded. The prior SchoolOS ZIP is not a code dependency.

#### Phase 02 — PostgreSQL, identity and tenant security

**Deliverables**
- Institutions, memberships, roles/grants, feature flags, audit events and tenant-aware foreign keys.
- RLS deny-by-default, restricted RPCs, tenant-scoped indexes/constraints and private storage policies.
- Owner-only platform-admin bootstrap, secure invitations/acceptance, MFA for privileged roles, recovery, school activation/suspension, role revocation and session invalidation.
- School-scoped support access with expiry and audit; provisioning alone grants no academic access.
- Two-school synthetic seed and negative tests for direct API/RPC/storage access, guessed IDs, joins, escalation and revoked membership.
- Local migration replay, backup/restore and schema validation runbooks.

**Source-recorded status (4 Dec 2026):** Phase 02.1 tenant-security, Phase 02.2.1 MFA enforcement, and Phase 02.2.2 admin-bootstrap/invitation database slices are locally applied. The plan reports 97/97 rollback-only pgTAP checks across four migrations. The Phase 02 release gate remains OPEN for Auth user flows, invitation acceptance UI, school lifecycle, API/storage tests, independent review and recovery controls. Do not mark Phase 02 accepted until those gaps pass.

#### Phase 03 — Guided UX, mobile PWA and offline sync

**Deliverables**
- Mobile-first, accessible role navigation; English/Hausa UI and error localisation; low-data layouts.
- Installable PWA app shell, service worker and explicit offline capability matrix.
- User- and tenant-scoped IndexedDB/Dexie records, versioned idempotent sync operations, expected record versions, tombstones, retry/backoff and conflict resolution.
- Local-saved versus server-confirmed state, last-sync display and recovery after logout, revocation, quota eviction and device restart.

**Gate:** Offline records survive reload/reconnect, replay is idempotent, score conflicts are visible and no cross-user/tenant cache leakage occurs.

### R1 — First-school pilot

#### Phase 04 — QR provisioning and self-configuring school setup

- High-entropy hashed, single-use, expiring and revocable invitations bound to the intended verified person and role.
- QR/link onboarding, atomic redemption, rate limiting and replay/forwarding tests.
- Resumable setup wizard for identity, sections, levels, class groups/arms, session/term, subjects, grading, ID format, management invitations and publish review.
- Editable setup templates only as suggestions; school configuration remains authoritative.

#### Phase 05 — Academic master data, IDs, staff and student enrolment

- Canonical tenant-scoped academic configuration: sections, levels, classes, arms, cohorts, sessions, terms and subjects.
- Permanent atomic student/staff IDs, legacy ID support and offline temporary ID resolution.
- Separate class-teacher and subject-teacher allocations with effective dates.
- Verified guardian links and a single canonical student enrolment.
- Teacher registration requests remain pending and outside the official roll until school approval.
- Student approval creates class enrolment and derived subject rosters once; Excel dry-run, duplicate review and idempotent import.
- Separate staff check-in/out ledger from student class attendance.
- Mobile Class and Subject workspaces, approved curriculum references and lesson notes.

#### Phase 06 — Public homepage, branding and external admissions

- Public school route initially `/s/{slug}` with published data only.
- School website pages, school identity, accessibility, SEO, admissions CTA and portal/result links.
- Image validation, compression, crop/focal point, EXIF removal, alt text, approvals and correct public/private storage separation.
- Secure admissions application, status workflow and exactly-once conversion to canonical enrolment after acceptance and authorised allocation.

#### Phase 07 — Assessment score sheet and academic records

- Versioned assessment scheme and configured maximums/weights; no fixed CA1/CA2/exam maximum in code.
- Decimal scoring, zero versus blank distinction, absent/exempt statuses and audited score revisions.
- Teacher selects allocated subject/class and sees the correct enrolled subject roster.
- Three tabs: Attendance (read-only projection of the authoritative class roll), CA and Exams.
- Phone-friendly student cards, search/filter, select/deselect all, individual save, validated all-or-nothing batch save, offline drafts and conflict review.
- Independent score calculation reconciliation and publication workflow.

#### Phase 08 — Task-driven MEL, early alerts and leadership drill-down

- Due-based tasks, expected/completed/overdue/exempted counts and evidence ownership.
- Indicators with numerator, denominator, source, target, due date, exclusions, version and data freshness.
- Drill-down: school → section → class → subject → teacher → week/task → evidence.
- Alerts with severity, deduplication, cooldown, acknowledgement, escalation, owner, action, deadline and resolution.
- Measure assessment tasks, missing scores, marking completion, coverage, enrolment notices and improvements; avoid punitive automated rankings.

#### Phase 09 — Results, parent activation and first live school

- Configurable review chain and completeness checks.
- Immutable published result snapshots; audited corrections as new versions.
- A4 results/broadsheets, relevant age-specific reports, QR authenticity without private-data exposure.
- Verified parent-child links, secure student activation, student ID/class plus hashed high-entropy PIN or portal account.
- Staging parallel run, independent reconciliation, mobile UAT, security/privacy review, backup/restore and written school sign-off.

**R1 pilot gate:** One consenting school completes an independently reconciled results cycle; teachers and parents can operate; security, privacy, recovery and user acceptance are signed off. Do not call the system live before evidence exists.

### R2 — Attendance assurance and academic planning

#### Phase 10 — Staff geofence and attendance assurance

- PostGIS campus boundaries/checkpoints and accuracy-aware location evidence.
- Staff check-in/out only, with limited location collection, signed rotating QR/NFC evidence and human exception review.
- Keep staff geolocation separate from student attendance and student result scores.

#### Phase 11 — National subject catalogue and living curriculum

- Acquire and verify NERDC/Ministry/WAEC/NECO and early-years sources, edition, effective cohort, provenance and rights.
- Versioned framework/subject/topic/objective/activity/assessment catalogue.
- Required/elective subject selections and school-specific pathways.
- Educator-approved curriculum change proposals; never silently replace an active version.

#### Phase 12 — Academic calendar, timetable and examination scheduling

- Versioned sessions, terms, holidays, events, exams, rooms and teacher availability.
- Constraint solver with hard clash checks and explainable infeasibility.
- Published timetable views and automatic expected work-plan tasks derived from timetable/curriculum.

### R3 — Learning and expanded school operations

#### Phase 13 — AI teaching and curriculum intelligence
- Provider adapter, retrieval over approved curriculum, citations, quotas and draft-only generated content.
- Teacher-reviewed lesson plans, notes, exercises, question banks and translations.
- Accuracy, age-suitability, Hausa quality, privacy, cost and prompt-injection evaluation; no autonomous high-impact decisions.

#### Phase 14 — Student learning, assignments and CBT
- Age-appropriate early-years/basic/upper-level student experiences.
- Lessons, assignments, submission, marking, feedback, notebooks and CBT.
- Offline resources only where rights permit; safeguarding and exam confidentiality.

#### Phase 15 — Parent engagement and notification channels
- Multi-child/multi-school guardian switching with relationship checks and revocation.
- Results, attendance, assignments, notices and safe school contact.
- In-app inbox first; optional push/email/SMS/WhatsApp only after consent, provider and cost approval.

#### Phase 16 — Advanced website, media, brand studio and domains
- No-code theme/template, page layout, content ordering, mobile/desktop preview, draft/publish/rollback.
- School-controlled media and public/private document workflows.
- Public prospectus, announcements and other optional features.
- Domain table, verified ownership, reserved slugs, canonical URLs, DNS/TLS and hostname routing.
- Start with `/s/{slug}`. Later add `school.schoolos.example` or verified school-owned domains after wildcard/Worker routing and tenant-host isolation are implemented. Cloudflare Pages `*.pages.dev` is not the wildcard tenant domain mechanism.

#### Phase 17 — Finance and optional school administration
- Fee schedules, invoices, ledger, manual transfer review, payment webhooks and reconciliation.
- Role separation, receipts, reversals and audit.
- Library, inventory, transport, hostel and other optional features behind independent feature flags.

### R4 — Scale and institutional intelligence

#### Phase 18 — Commercial multi-school operations
- Repeatable tenant onboarding, plans/feature configuration, quotas and usage metering.
- Restricted/audited support, offboarding/export and service cost model.
- Performance, term-end concurrency, monitoring, help centre, incident and SLA processes.

#### Phase 19 — Government MEL, GIS and interoperability
- Lawful jurisdiction-scoped ministry/SUBEB/board/LGEA access; aggregate-first reporting.
- School locations, facilities, resource gaps and interventions with source-quality metadata.
- Approved EMIS/OneRoster-aligned adapters, mapping, reconciliation and data-sharing agreements.

#### Phase 20 — Advanced intelligence, enterprise assurance and continuity
- Assess data sufficiency/bias before predictive models; compare with transparent rules.
- Human-reviewed recommendations only; no automatic grading, punishment or permanent labels.
- Independent penetration, dependency, secret, accessibility, device and load testing.
- Encrypted backup and tested recovery objectives, incident drills, retention/deletion and release promotion controls.

## 5. Non-negotiable data and MEL rules

- Internal UUIDs; every tenant-owned record has institutional ownership and tenant-aware keys/constraints.
- Sections, levels, classes, arms, subjects and ordering are school-owned data, not fixed application enums.
- Student class enrolment is canonical; subject rosters derive from effective enrolment and subject selections.
- Class attendance is authoritative for the class register. Subject attendance is separate. Staff attendance/geolocation never creates a pupil attendance mark.
- Score policy is versioned and enforced server-side. Zero is a score; blank is missing; absence and exemption have explicit status.
- Published academic history is immutable. Corrections create audited versions.
- MEL snapshots are derived and reproducible from source events; show numerator, denominator, exclusions, data quality/freshness and version.
- Platform Admin provisioning does not grant access to student academic records. School support access is restricted, temporary and audited.
- Public pages expose only approved public records. Private documents and identifiable student images use separate access-controlled storage and approval workflows.

## 6. Subdomain and public URL decision

**Pilot:** use `https://<platform-project>.pages.dev/s/<school-slug>` for each school website. This is compatible with one static Cloudflare Pages project and database-driven routing.

**Later Phase 16:** if the platform owns a domain such as `schoolos.example`, map `greenfieldacademy.schoolos.example` to the same tenant-aware application through an edge hostname router (for example, a Cloudflare Worker with wildcard DNS on a domain the platform controls), with a verified hostname-to-school record. A school-owned domain can be separately verified and mapped. The `pages.dev` hostname is the single Pages project address; do not promise `greenfieldacademy.schoolos.pages.dev` as an automatic tenant subdomain.

Required controls: reserve platform/system slugs; verify DNS/domain ownership; enforce unique normalized hostnames; resolve host to active published school; use canonical URLs; test unknown hosts, cross-school host spoofing, caching, auth redirects, cookies and PWA origin separation; support domain detach/revoke and TLS status.

## 7. Immediate next execution sequence

1. **Phase 00:** approve PRD/SRS and requirements register, confirm pilot assumptions and privacy baseline.
2. **Phase 01:** create the empty EduOS repository and required workspace, docs and CI contracts. Validate a clean clone; do not copy the SchoolOS ZIP.
3. **Phase 02:** continue from the existing source-recorded database slices only in the authorised greenfield workspace. Close Auth, MFA UI, invitation acceptance, school lifecycle, API/storage, independent review and recovery gaps.
4. **Phase 03:** complete mobile/PWA/offline protocol before offline score entry or other offline claims.
5. **Phase 04–09:** implement the first-school vertical slice in dependency order and stop for each acceptance gate.
6. Begin R2 only after first-school results and MEL readiness are accepted; R3/R4 remain progressively gated.

## 8. Status and evidence discipline

Use only the master-plan vocabulary: `Not started → In progress → Implemented → Verified → Accepted → Released`, with `Blocked` explicit. For each step record changed files, migrations, exact commands, test counts/results, manual acceptance, security review, evidence paths, risks, rollback and approvals. A coded item is not automatically tested; a passing local test is not automatically accepted; no release/deployment is claimed without owner approval and evidence.

## 9. Source document

This mapping is derived from the uploaded **EduOS — Greenfield enterprise development & production master plan, version 1.1, 4 December 2026**. Where this mapping summarises it, the master plan remains controlling. If requirements conflict, record an ADR/owner decision rather than silently changing the approved direction.
