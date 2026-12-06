PRODUCT  /  ENGINEERING  /  IMPLEMENTATION

# EduOS

## Greenfield enterprise development & production master plan

Complete execution playbook and ChatGPT Work prompt library

Version 1.1 of the plan  |  4 December 2026

Status: approved direction; greenfield implementation in progress. Phase 01 is locally verified. Phase 02.1 tenant-security, Phase 02.2.1 MFA enforcement and Phase 02.2.2 admin-bootstrap/invitation database slices are locally applied; 97/97 rollback-only pgTAP checks pass across four migrations. The Phase 02 release gate remains open for Auth user flows, invitation acceptance UI, school lifecycle, API/storage tests, independent review and recovery controls.

Enterprise school management, learning, monitoring, evaluation and education intelligence.

## Delivery mandate

One fresh codebase. One documentation source of truth. One authorised school operational first. Subsequent phases expand functionality without disrupting live academic records.

## Document control

| Field | Definition |
| --- | --- |
| Scope | All agreed requirements in the EduOS conversation, with latest QR onboarding and public admissions decisions. |
| Baseline | Empty repository; prior V0.1.0 and V0.2.0 prototypes are requirements references only, not code dependencies. |
| Audience | Product owner, ChatGPT Work, engineers, school leadership and implementation coordinators. |
| Companion | Work kit: Markdown master plan, AGENTS.md and reset requirements register. |
| Approval | Owner and appropriate school/security/education reviewers approve each release gate. |
| Version 1.1 amendment | Clarifies Platform Admin versus each school's School Admin, data-driven academic structures, mobile-first teacher workflows, approval-gated student registration, authoritative class attendance and school-configured assessment caps. |

The product name, technology choices, pilot location and commercial assumptions are provisional. No domain, government agreement, deployment or certification is claimed.


---

# 01 / How to use this playbook

Execute one numbered step at a time. The shaded prompts are instructions to copy into ChatGPT Work after providing authorised access to the new repository. Each step inherits the master prompt and its phase gate. Do not ask an agent to implement all phases in one uncontrolled run.

## Release map

| Release | Phase(s) | Outcome |
| --- | --- | --- |
| R0 | 00–03 | Validated scope, reproducible repository, secure database and offline architecture. |
| R1 / V1.0 | 04–09 | QR setup, staff/student records, staff check-in/out and class-teacher attendance, public admissions, score sheets, base MEL, alerts and first verified live results. |
| R2 | 10–12 | Geofenced staff check-in, advanced attendance assurance, approved national curriculum catalogue, calendar, timetables and automatic work plans. |
| R3 | 13–17 | AI, LMS, parents, advanced website and optional administration. |
| R4 | 18–20 | Commercial scale, government/GIS, advanced analytics and assurance. |

## Execution protocol

1. Read AGENTS.md, plan, register, last handoff and ADRs. Verify workspace and branch. 2. Select the first unaccepted step whose dependencies are met; define tests and data/security implications. 3. Implement a vertical slice with migrations, server rules, UI, tests and docs. 4. Run checks and record real evidence. 5. Request gate review; never confuse coded, tested and accepted. 6. Commit only with authorised scope; never deploy or push without approval.

## Planning assumptions

A focused team may target a 4–5 month first-school milestone and 12+ months for broader scope, with overlapping streams. These are not commitments; solo development, content licensing and institutional reviews may extend the timeline. Security, offline recovery and result accuracy are mandatory before live use. Free tiers are for experimentation, not guaranteed enterprise capacity.

## Phase status vocabulary

Not started → In progress → Implemented → Verified → Accepted → Released. Blocked is an explicit state. No prior demo test is inherited as evidence for this greenfield build.


---

# 02 / Phase navigation

Each phase has its own setup, three execution prompts, acceptance gate and rollback instruction. Page numbers below correspond to the intended one-page phase layout. Word navigation headings are also available.

| Phase | Title | Page |
| --- | --- | --- |
| 00 | Discovery, product baseline and governance | 9 |
| 01 | Greenfield repository and developer setup | 10 |
| 02 | PostgreSQL, identity and tenant security | 11 |
| 03 | Guided UX, mobile PWA and offline sync | 12 |
| 04 | QR provisioning and self-configuring school setup | 13 |
| 05 | Academic master data, IDs, staff and student enrolment | 14 |
| 06 | Public homepage, branding and external admissions | 15 |
| 07 | Assessment score sheet and academic records | 16 |
| 08 | Task-driven MEL, early alerts and leadership drill-down | 17 |
| 09 | Results, parent activation and first live school | 18 |
| 10 | Staff geofence and attendance assurance | 19 |
| 11 | National subject catalogue and living curriculum | 20 |
| 12 | Academic calendar, timetable and examination scheduling | 21 |
| 13 | AI teaching and curriculum intelligence | 22 |
| 14 | Student learning, assignments and CBT | 23 |
| 15 | Parent engagement and notification channels | 24 |
| 16 | Advanced website, media, brand studio and domains | 25 |
| 17 | Finance and optional school administration | 26 |
| 18 | Commercial multi-school operations | 27 |
| 19 | Government MEL, GIS and interoperability | 28 |
| 20 | Advanced intelligence, enterprise assurance and continuity | 29 |

Appendices: operational acceptance, data/MEL rules, release handoff and references follow the phase library.


---

# 03 / Master prompt for ChatGPT Work

Copy this first into a Work session. Attach the Work kit or grant access to its files. Replace the example path with the actual empty folder you authorise.

> Act as the lead architect, DevOps engineer, data engineer, backend and frontend engineer, web developer, GIS/MEL specialist, security engineer, QA lead and delivery coordinator for EduOS. Start from scratch in the new empty folder C:\Projects\EduOS-Greenfield (replace with my authorised path). Do not reuse, import or migrate earlier EduOS source code, schemas or prototype data. Use the supplied greenfield plan and reset requirements register as the controlling specification. First verify access, installed tools and permissions. The workspace must contain no existing application source or data; only the supplied planning files and a newly initialised .git directory are permitted. If unrelated or previous project files exist, stop before writing and request a new location. Do not access unrelated local files.

Implement Phase 00 first, then Phase 01, and continue only through approved dependency gates. For each step, state the requirement IDs, intended changes, test plan and risks; implement complete vertical slices with secure server-side validation, tenant isolation, mobile-first UX and appropriate offline support. Use synthetic data only until the first-school gate. Keep school configuration database-driven and independent. Prefer the approved production stack; if unavailable, document a blocker rather than silently replace it.

Maintain AGENTS.md, numbered phase setup guides, docs/00-index.md, requirements.csv, architecture decisions, schema/API documentation, test evidence, release notes and rollback plans. Give exact commands actually run and distinguish automated tests from manual acceptance. Do not claim a test, deployment, file modification or approval occurred unless verified. Do not create external accounts, push, deploy, incur costs, access real student records or modify production infrastructure without explicit authorisation. Preserve prior accepted work and stop at unresolved critical security or data-integrity gates.

At the end of each step, report changed files, requirements status, commands and results, blockers, manual verification, remaining risks, next step and required approval. Do not promise background work. If local filesystem/terminal access is unavailable, say so and provide owner-executable commands or use an authorised repository. The immediate goal is the first secure live school for results and task-driven MEL, with professional homepage and guided onboarding.

## Workspace access

ChatGPT Work and desktop capabilities vary by account and platform. Grant only the chosen project folder when supported. Otherwise use a connected private repository or exchange ZIPs; the cloud browser does not automatically see your PC. Never hand an agent database passwords in chat.


---

# 04 / Local setup from an empty folder

Run these commands in Windows PowerShell, only after choosing a new path. They create no application source by themselves. Phase 01 will scaffold and validate the actual repository.

```powershell
Get-Command git,node,npm,docker -ErrorAction SilentlyContinue
git --version
node --version
npm --version
# Check pnpm and Supabase CLI once installed
pnpm --version
supabase --version
$root = "C:\Projects\EduOS-Greenfield"
if (Test-Path $root) {
  if (Get-ChildItem -Force $root) { throw "Choose an empty folder" }
} else { New-Item -ItemType Directory -Path $root | Out-Null }
Set-Location $root
Get-Location
Get-ChildItem -Force
git init -b main
```

Copy only the Work kit planning files into the new repository after the empty-folder check. Do not extract the old project ZIP there. Move the register to docs/requirements.csv, keep AGENTS.md at root and save the Markdown plan as docs/production-master-plan.md.

## Once scaffolded (Phase 01)

```powershell
pnpm install --frozen-lockfile   # after lockfile exists
pnpm lint
pnpm typecheck
pnpm test
pnpm build
# After local Supabase configuration exists:
supabase start
supabase db reset   # local disposable database only
# use documented project script for browser tests
pnpm test:e2e
```

These script names are required interfaces, not commands guaranteed to work before the agent implements them. Use the package manager supported installation method and lockfile; never run an unreviewed downloaded script. Review git status and .gitignore before committing.

## External environment setup

Later, create separate staging and production projects with owner approval. Use distinct credentials, approved HTTPS origins and managed secrets. Staging uses synthetic data. Document deployment steps, migration commands, rollback and backups in the relevant numbered phase guide.


---

# 05 / Target architecture and engineering ownership

Choose a modular monolith with clear package boundaries. Split services only after measured capacity or operational need. Pin and verify all compatible versions during Phase 01.

| Layer | Design choice |
| --- | --- |
| UI / public web | React + Vite + TypeScript; accessible component system, Tailwind, i18next; server-rendered/prerendered public content via hosting-compatible route. |
| Data / backend | Supabase PostgreSQL/Auth/Storage, RLS, controlled RPC/Edge Functions, PostGIS, transactional outbox. |
| Offline | Workbox service worker, Dexie/IndexedDB, explicit versioned sync protocol; TanStack Query for online data. |
| Reports / media | Recharts, ExcelJS, PDF generation adapter; approved image processing and private/public storage. |
| Hosting / DevOps | Cloudflare Pages for pilot if suitable, Workers/DNS for routing, GitHub Actions; local/staging/live separation. |
| Testing / intelligence | Vitest, Playwright, pgTAP, k6; constraint solver for timetables, AI provider adapter, structured rules first. |

## Logical request flow

Public visitor → verified hostname/slug → published website. Authenticated user → verified membership → scoped API/RPC → tenant constraints/RLS → PostgreSQL transaction → outbox → alerts and reporting. Offline device → scoped local queue → authenticated sync → version check → server acknowledgement. Government → authorised jurisdiction → aggregate views first.

## Accountability

| Role | Owns / approves |
| --- | --- |
| Product & coordinator | Scope, priorities, school sign-off, training and dependency tracking. |
| Architect / engineering | ADR, API/data contracts, migrations, UI, offline and integration. |
| Education & MEL | Curriculum rights and accuracy, assessment rules, indicator definitions, interventions. |
| DevOps / security / QA | CI, infrastructure, privacy review, testing, recovery and release gates. |

Schools own configuration and academic records; platform support is restricted and audited. Government access is scoped by lawful jurisdiction, not global database access.


---

# 06 / Repository and documentation contract

Suggested monorepo layout (create directories only when needed). No prior code or database is required.

```powershell
eduos-greenfield/
  AGENTS.md  README.md  CHANGELOG.md
  apps/portal/          apps/public-web/
  apps/enterprise/      apps/government/
  packages/ui/          packages/contracts/
  packages/domain/      packages/sync/
  packages/academic/    packages/mel/
  packages/onboarding/  packages/intelligence/
  supabase/migrations/  supabase/functions/
  supabase/tests/       supabase/seed.sql
  tests/                scripts/
  docs/00-index.md      docs/requirements.csv
  docs/production-master-plan.md
  docs/adr/             docs/phase-guides/
  docs/evidence/        docs/runbooks/
  .github/workflows/    .env.example
  pnpm-workspace.yaml  pnpm-lock.yaml
```

## Single source of truth

Maintain the Markdown plan as the controlled specification and the CSV as the live traceability register. Each step guide must record prerequisites, exact setup commands, paths, configuration keys (no values), migrations, verification, troubleshooting, limitations and rollback. Include a merge script that orders numbered guides and produces a consolidated Markdown guide; regenerate it at every accepted release.

## Database architecture rules

Use internal UUIDs; institutional ownership on all school records; tenant-aware foreign keys and unique constraints. Separate public published views from private operational data. Academic version history is immutable after publication. Use migrations, not dashboard-only schema edits. Build a canonical student enrolment and authoritative score record; derived MEL snapshots are reproducible from events. School sections, level names/codes, classes, arms, subjects and ordering are tenant-owned database configuration, never hard-coded enums/constants. Platform templates can seed optional suggestions but cannot constrain a school's valid structure. Each School Admin controls that school's setup; Platform Admin provisioning does not grant access to student marks.

## Phase guide template

Title/version • requirements IDs • prerequisites • commands • configuration • database changes • user workflow • tests/evidence • security review • known gaps • rollback • reviewer/date • next step.


---

# 07 / Scope and production sequencing

The first school should not wait for AI, GIS, full curriculum coverage, finance or government integration. However, security, guided setup, a public homepage, public admissions, teacher score sheets, basic task-driven MEL, alerts and verified results must work together.

| Required before V1.0 | Progressive after V1.0 |
| --- | --- |
| Verified tenant and role isolation; MFA for privileged accounts | Additional government roles and dedicated deployments |
| QR invitations, guided school setup, school templates and role-scoped bootstrap | Advanced logo/letterhead editor and full website designer |
| Independent class/subject settings, permanent IDs, staff/student/guardian records, reviewable staff check-in/out and student class attendance | Full national and optional international curricula; living curriculum |
| Public branded landing page and secure external admissions; authorised conversion | Optional fees, interviews, advanced prospectus and third-party integrations |
| Offline score drafts, robust sync, assessment table, grade calculation, audit and publication | Automatic timetable/lecture tasks, notebook/assignment integrations, AI and CBT |
| Due-based assessment MEL, missing-score alerts, enrolment notices, drill-down, parent results | Full early warning, intervention analytics, GIS attendance, predictive models |
| Pilot sign-off, recovery, security, mobile UAT and operational support | Commercial onboarding, state/LGA analytics, EMIS interoperability |

## Dependencies that cannot be bypassed

Approved curriculum reference before representing content as official; verified allocation before exposing class records; server acknowledgement before definitive enrolment/attendance notices; independent result reconciliation before publication; human review before high-impact AI decisions.

Pilot school and data access are not confirmed. Use fictional data until approvals are obtained. Example class labels and IDs are configurable, not compulsory national rules.

## Release safety

Each module is enabled via server-enforced feature flag, with default disabled until the relevant school setup and verification complete. Subsequent releases must preserve academic history and pending offline operations.


---

# Phase 00 / Discovery, product baseline and governance

**Release / dependency** R0 / planning  |  Requires: None

**Accountable disciplines** Product owner • Coordinator • Education/MEL leads

**Objective** Convert the complete conversation into a controlled, testable scope; agree the first school’s real workflow without assuming its participation.

## Setup and prerequisites

Obtain permission for interviews; use fictional registers, score sheets, report templates and calendars. Record the actual Windows workspace, budget, roles, device/connectivity profile and regulatory constraints. Confirm the omitted Basic 6 mapping; do not invent a school or approval.

## Copy-ready execution prompts

### 00.1  Requirements and scope

> Create a fresh PRD, SRS outline, decision log and requirements.csv from this playbook and its seed register. Give every requirement an owner, phase, dependency, acceptance test and evidence field. Mark every item Not started; resolve conflicts with the latest user decisions.

### 00.2  Field validation and MEL baseline

> Document the school’s current admission, class allocation, score, marking and results workflow using synthetic examples. Define baseline timing, completeness and adoption measures, outcome definitions, pilot boundaries and sign-off officers. Identify compulsory curriculum and assessment decisions requiring educator review.

### 00.3  Privacy and commercial discovery

> Draft a data inventory, lawful-purpose/retention matrix, controller/processor responsibilities, safeguarding and procurement checklist; benchmark competing systems through authorised demos and validate willingness to pay. Separate assumptions from verified facts.

## Acceptance and rollback

**Gate** Approved scope, pilot candidate (not necessarily committed), baseline measurement plan, role matrix, privacy risk register and requirements traceability; no real records until authorised.

**Rollback** If unresolved, record decision blockers and proceed only with synthetic, reversible work.

Phase evidence: docs/phase-guides/00-setup.md; docs/evidence/00/; update requirements.csv and CHANGELOG.md.


---

# Phase 01 / Greenfield repository and developer setup

**Release / dependency** R0 / foundation  |  Requires: 00 (scope baseline)

**Accountable disciplines** DevOps • Architect • QA

**Objective** Create an entirely new codebase and documentation library; do not import V0.1.0/V0.2.0 source, databases or claimed test results.

## Setup and prerequisites

Use a new approved empty directory, e.g. C:\Projects\EduOS-Greenfield. Verify Git, supported Node LTS, pnpm, Docker and browser tools. Review official installation guides; pin compatible versions and record exact commands. No cloud account, package installation with side effects or remote push without required permission.

## Copy-ready execution prompts

### 01.1  Bootstrap repository

> Confirm the target directory is empty except for supplied planning files and newly initialised Git metadata, and not nested in another repository. Initialise Git if not already initialised; scaffold a pnpm TypeScript workspace, React/Vite portal, public web app and shared packages; create .gitignore, .env.example, lockfile and AGENTS.md. Do not copy old code or delete other files.

### 01.2  Build and CI

> Configure TypeScript strict mode, ESLint, formatting, unit/integration/browser tests, secret/dependency scanning and GitHub Actions with least-privilege permissions. Add scripts for install, lint, typecheck, build, test, local DB reset (local only), seed and doc merge. Run from a clean checkout.

### 01.3  Documentation and release controls

> Create docs/00-index.md, ADRs, architecture, numbered phase guides, evidence folder, requirements register and changelog. Set up local/staging/production separation, pull request checks, feature flags, migration and rollback conventions. Publish nothing externally.

## Acceptance and rollback

**Gate** Clean clone reproducibly installs, builds and passes real checks; no secrets in Git; README commands tested and logs attached.

**Rollback** Revert the feature branch or fix dependency pins; preserve approved user files. If registry is blocked, report instead of changing the production stack silently.

Phase evidence: docs/phase-guides/01-setup.md; docs/evidence/01/; update requirements.csv and CHANGELOG.md.


---

# Phase 02 / PostgreSQL, identity and tenant security

**Release / dependency** R0 / secure core  |  Requires: 01

**Accountable disciplines** Backend • Data engineer • Security

**Objective** Build the authoritative database and permissions first, with multi-school isolation even for a single pilot.

## Setup and prerequisites

Install pinned Supabase CLI and Docker; use local Supabase with synthetic seeds. Plan distinct staging and production projects. Record public URL/publishable key separately from server-only secrets; never place service-role secrets in browser bundles.

## Copy-ready execution prompts

### 02.1  Schema and policies

> Write ordered SQL migrations for institutions, memberships, roles, grants, groups, feature flags and audit events. Distinguish Platform Admin operations from tenant School Admin operations. Use UUIDs, institution-scoped composite foreign keys and unique constraints, RLS deny-by-default, restricted RPCs and private storage. Define explicit role/permission tests for every read and write. Keep school names, sections, levels, classes, arms and subjects out of application enums and fixed code lists; tenant-scoped configuration will be implemented in Phase 05. Phase 02.1 delivers the local schema, forced RLS, read-only client grants, draft-only idempotent provisioning and 39 database assertions; Phase 02.2/02.3 and the full release gate remain open.

### 02.2  Authentication and lifecycle

> Use Supabase Auth verified contacts, recovery links and MFA for privileged roles. Implement Platform Admin school creation, controlled School Admin invitations, activation/suspension, school switching, scoped support access with expiry/audit, role revocation and session invalidation. Ensure a client-supplied tenant ID is never authoritative and tenant provisioning alone grants no access to academic records.

Implementation note · Steps 02.2.1–02.2.2 locally enable TOTP policy, enforce Auth-signed AAL2 claims for Platform Admin and selected school-management permissions, and add owner-only bootstrap plus an audited invite/accept database and Edge Function flow. The invite endpoint is disabled by default until its mobile acceptance UI exists. Auth login/MFA/recovery UI, school activation/suspension and remaining lifecycle/API/storage gates stay open.

### 02.3  Database QA and operations

> Seed two synthetic schools, staff and guardians. Test direct API, RPC, joins, storage, guessed IDs, membership revocation and attempted escalation. Document migration replay, schema checks, local reset, backup/restore and secure initial enterprise-admin bootstrap.

## Acceptance and rollback

**Gate** Both schools isolated across DB, API and files; role matrix passes negative tests; privileged credentials remain server-side; migrations replay cleanly.

**Rollback** Disable affected routes/flags; restore staging from verified backup or apply forward-fix migration; never reset production.

Phase evidence: docs/phase-guides/02-setup.md; docs/evidence/02/; update requirements.csv and CHANGELOG.md.


---

# Phase 03 / Guided UX, mobile PWA and offline sync

**Release / dependency** R0 / offline core  |  Requires: 01–02

**Accountable disciplines** Frontend • Backend • Security • QA

**Objective** Build simple task-oriented navigation and a secure synchronisation foundation, not merely a cached website.

## Setup and prerequisites

Create design tokens, English/Hausa localisation, accessible components, manifest, HTTPS staging plan, service worker and IndexedDB schema. Test target Android phones and iOS browser behaviour; initial activation online and installation user-approved.

## Copy-ready execution prompts

### 03.1  Mobile UX and language

> Make the phone the primary design target for admin, teacher and results workflows; then support tablets and desktop. Build five-item maximum role navigation, guided forms, 44–48 px touch targets, 320 px layout support, plain errors, readable fonts and low-data mode. Teacher Class, Subject and Results work must remain usable without wide-table horizontal scrolling. Translate interface, errors, notices and setup flows; test Hausa with fluent reviewers and accessibility keyboard/screen reader checks.

### 03.2  Offline protocol

> Implement user+tenant-scoped IndexedDB, app-shell cache, resource manifest, versioned operations with UUID idempotency, expected record versions, server transactional validation, delta cursor/tombstones, retry backoff and conflict resolution. Show local-saved vs confirmed and last sync. Trigger on launch/focus/reconnect/manual, not assumed background delivery.

### 03.3  Data/device safeguards

> Limit cached data by role, device approval, expiry and sensitive-data policy; shared devices default no private cache. Test logout with pending drafts, revocation, storage quota/eviction, interrupted upload, clock drift, tenant switching and schema upgrade. Never claim remote wipe or guaranteed closed-app sync.

## Acceptance and rollback

**Gate** Offline permitted tasks survive reload/reconnection on target devices, replay is idempotent, conflicting scores never silently overwrite, no cross-user cache leakage.

**Rollback** Stop new sync uploads if protocol incompatible; retain unsent operations safely, support export/recovery and forward migration.

Phase evidence: docs/phase-guides/03-setup.md; docs/evidence/03/; update requirements.csv and CHANGELOG.md.


---

# Phase 04 / QR provisioning and self-configuring school setup

**Release / dependency** R1 / pilot core  |  Requires: 02–03

**Accountable disciplines** Backend • Frontend • Security • Coordinator

**Objective** Enable a director or delegated principal to activate a ready-to-use school without coding or manual database setup.

## Setup and prerequisites

Configure approved canonical origin, token service, expiry/use limits, role scope and verified-contact workflow; seed editable school templates for early childhood, primary, secondary, combined and custom.

## Copy-ready execution prompts

### 04.1  Invitations and activation

> Implement assisted central registration or standalone activation invitation. Generate real QR and link for a high-entropy hashed, single-use management token bound to intended contact/role; enforce expiry, revocation, atomic redemption and rate limits. Shared staff codes create pending requests only. Test scan over HTTPS; no silent app installation.

### 04.2  Setup wizard

> Build resumable step-by-step wizard: school identity, abbreviation, logo, colours, location, classes/arms, current session/term, subject framework, grading, ID formats, management invites, enrolment controls and publish review. Use recommended editable defaults; flag missing mappings. Keep optional modules skippable.

### 04.3  Workspace bootstrap

> After authentication/approval, fetch role-scoped configuration and versioned resources, guide PWA install, display download progress and onboarding checklist. Implement setup health checks, invitation audit and later module-specific setup assistants. Verify no access before approval.

## Acceptance and rollback

**Gate** New director activates and configures school independently; expired/replayed/forwarded invitations cannot escalate privileges; two schools provision separately.

**Rollback** Revoke invitations, resume saved draft, suspend incomplete tenant; do not remove activated records.

Phase evidence: docs/phase-guides/04-setup.md; docs/evidence/04/; update requirements.csv and CHANGELOG.md.


---

# Phase 05 / Academic master data, IDs, staff and student enrolment

**Release / dependency** R1 / pilot core  |  Requires: 04

**Accountable disciplines** Data engineer • Backend • Frontend

**Objective** Create a canonical academic register with independent configuration, one registration per student and automatic teacher allocations.

## Setup and prerequisites

Load a verified pilot subject subset with source/version metadata; use synthetic school register templates. Model section, level/year group, class, arm, cohort, term, effective enrolment and subject electives as tenant configuration. Do not make example local labels (including Basic or Upper Basic names) enums or require one national progression. Preserve empty, renamed and school-defined structures, including the unresolved Basic 6 mapping, without source changes.

## Copy-ready execution prompts

### 05.1  Data model and IDs

> Build versioned tenant-owned academic configuration, school-managed subjects, enrolments, separate class-teacher and subject-teacher allocations, verified guardian links and permanent public IDs. Provide token builder for year, school, entry class, category, campus and serial, e.g. 26/EVAB9/001 or EVA/26/B9/001. Validate reset scope uniqueness; allocate atomically online, use offline temporary IDs, never reuse or change on promotion. Support legacy IDs. A new school-defined section, level or class must appear through persisted configuration and permissions, without a code change or redeployment.

### 05.2  Staff and student workflows

> Open/close role/class enrolment windows, capacity and invitations. Let staff self-register and request class/subject assignments; School Admin approves or assigns directly. Provide school-configured staff check-in/out with server-recorded times, offline-pending state and a reviewable exception flow; do not collect location in this baseline. Keep this staff ledger separate from the authoritative pupil class roll and the later result Attendance tab. Permit authorised teachers to submit student-registration requests, but keep each request pending and outside the official roster, attendance, result and MEL records until School Admin approval. Approval creates one canonical enrolment and distributes it to approved class/subject allocations once. Provide mobile-first Class and Subject workspaces: assigned roster, progress, class roll, subject/class roster, approved curriculum items and lesson notes. Derive subject rosters automatically from effective enrolment.

### 05.3  Import and notification transaction

> Build Excel dry-run, duplicate review, row errors, reconciliation and idempotent commits. In enrolment transaction allocate ID/class/subjects and outbox event; notify only relevant teachers, update registers and due obligations from effective date. Validate closures on server, no duplicate event or retroactive fake overdue work.

## Acceptance and rollback

**Gate** Authorised staff and students can register; closed/over-capacity/duplicate/cross-tenant requests handled; roster and notice update exactly once; ID collision concurrency test passes.

**Rollback** Pause enrolment, reconcile failed rows, cancel uncommitted imports; use audited transfer/correction instead of deleting histories.

Phase evidence: docs/phase-guides/05-setup.md; docs/evidence/05/; update requirements.csv and CHANGELOG.md.


---

# Phase 06 / Public homepage, branding and external admissions

**Release / dependency** R1 / pilot core  |  Requires: 04–05

**Accountable disciplines** Web • Frontend • Backend • Data engineer

**Objective** Give each school a professional public digital front door and safe application flow before the first result cycle.

## Setup and prerequisites

Use a template-driven public site at /s/{slug}, with separate authenticated portal routes; verify school identity, approved text/photos and admission settings. Configure private document bucket, media limits and contact verification.

## Copy-ready execution prompts

### 06.1  School website and branding

> Build responsive public pages with logo, accessible brand colours, motto, academic sections, facilities, staff showcase, gallery/contact, admissions CTA, portal links, prospectus and result/status links. Upload approved images with size/MIME checks, sanitisation, compression, crop/alt text, placement and EXIF removal; draft/publish, canonical URL and SEO. No fake school claims.

### 06.2  External applications

> Implement configurable class/session windows, capacity, requirements, fee-off default, verified guardian contact, resumable form and secure status access; application reference is not authentication. Model submitted/reviewed/waitlisted/offered/accepted/rejected/enrolled transitions, examination/interview and letter workflows where enabled. Protect uploaded documents.

### 06.3  Conversion and external integration

> After acceptance and authorised class allocation convert application exactly once into the canonical student register using Phase 05 transaction. Keep separate internal enrolment permissions. Add public QR, status notice, capacity/funnel metrics and an adapter contract for schools using existing admissions APIs/webhooks/validated imports; no live third-party connection without approval.

## Acceptance and rollback

**Gate** Anonymous visitors see only published public data; secure contact-based status; accepted applicant becomes one enrolled student and teachers receive scoped notice; mobile site and forms tested.

**Rollback** Unpublish affected page, close admissions or disable integration; preserve submitted applications and prior versions.

Phase evidence: docs/phase-guides/06-setup.md; docs/evidence/06/; update requirements.csv and CHANGELOG.md.


---

# Phase 07 / Assessment score sheet and academic records

**Release / dependency** R1 / pilot core  |  Requires: 03,05

**Accountable disciplines** Backend • Frontend • Data engineer • Education

**Objective** Build the teacher’s fast, responsive mark sheet as the first core academic product.

## Setup and prerequisites

Obtain approved scoring/rounding/grade rules and sample score sheets; define School Admin controls for assessment components, maximum marks, weights, deadlines, attempt eligibility and qualitative nursery rubrics. Example CA1 20, CA2 20, Exam 60 is not mandatory. Implement Phase 07 class-roll records before using attendance in results; Phase 10 adds geographic staff evidence and enhanced attendance handling.

## Copy-ready execution prompts

### 07.1  Assessment domain and validations

> Create versioned assessment definitions and School Admin-approved maxima/caps/weights, score cells keyed by enrolment/subject/component/term, absence/exemption/missing statuses, decimal arithmetic and audit history. The server enforces the effective policy per save. Separate attendance records, marking, score entry and submission. Zero is valid; blank remains missing; totals only when policy allows. Enforce allocated-teacher writes and optimistic concurrency.

### 07.2  Responsive mark sheet

> Build Results after the teacher selects an allocated subject and class. Show three clear tabs: Attendance, CA and Exams. Attendance is a read-only projection of the authoritative class-teacher roll, with a link to its correction workflow. CA and Exams use components configured for that school and term. In each tab show the correct roster with search, filters, select/deselect controls, sticky name/ID on wider screens and phone cards at narrow widths. Support keyboard/numeric entry, single-record save and validated all-or-nothing batch save; display each invalid/conflicting row and retain its draft. Never allow a browser to raise a configured score maximum. Keep Excel paste/import/export preview, missing/updated/rejected filters, per-component and student completion, totals/grades and last update. Offer resume next incomplete record and accessible status text.

### 07.3  Sync and regression

> Connect authorised offline drafts to Phase 03 versioned queue, server validation, conflict review, change history and submission locks. Test concurrent edits, zero, absences, mark maxima, decimals, transfer/admission eligibility, malformed paste and interrupted sync. Independently reconcile calculations against approved manual sheet.

## Acceptance and rollback

**Gate** All calculation cases correct; a teacher completes class attendance and a result cycle on a phone without horizontal scrolling, then on desktop; score maxima and allocation are checked server-side; the Attendance tab reconciles to the class-teacher source; batch and individual saves are attributable and no invalid write or draft is silently lost; completion indicators reconcile.

**Rollback** Disable score entry for affected component, preserve drafts and restore approved snapshot via authorised correction.

Phase evidence: docs/phase-guides/07-setup.md; docs/evidence/07/; update requirements.csv and CHANGELOG.md.


---

# Phase 08 / Task-driven MEL, early alerts and leadership drill-down

**Release / dependency** R1 / pilot core + R2 extensions  |  Requires: 05,07

**Accountable disciplines** MEL lead • Data engineer • Backend • Frontend

**Objective** Turn academic responsibilities into measured performance and actionable intelligence; include the core in the first school release.

## Setup and prerequisites

Define indicator reference sheets: ID, unit, numerator, denominator, source, target, due date, scope, exclusions, owner, verification, version. Start with manual term tasks; later derive from timetables and curriculum.

## Copy-ready execution prompts

### 08.1  Work plans and evidence

> Create tasks for lessons, curriculum, lesson notes, assignments issued/marked, physical notebooks submitted/marked, CA1/CA2/exam conducted/marked/entered/submitted and clearance. Track expected by today, done, term remaining, overdue, exemptions and self/system/supervisor evidence separately. Do not sum unlike units or penalise future work, approved leave or unsubmitted scripts.

### 08.2  Management intelligence

> Build director/principal/VP/HOD and teacher-self dashboards with filters and drill-down school→section→class→subject→teacher→week/task→evidence, teacher-centric path, heatmaps, comparable student trends, configurable weights/targets, classroom observation, disputes, exports and intervention tracking. Distinguish stale/missing data and quality from completion.

### 08.3  Alert lifecycle

> Use transactional outbox, idempotent workers and scheduled due checks; role-scoped notices for new students, invalid/missing scores, overdue marking, low coverage/attendance, academic decline and positive improvement. Include severity, cooldown, dedup, acknowledgement, escalation, owner/action/deadline, resolution and follow-up; in-app realtime/polling, offline delivery on sync; avoid punitive automated rankings.

## Acceptance and rollback

**Gate** Pilot assessment tasks and missing-score/deadline/enrolment alerts reconcile with source data; leadership drills to evidence; duplicate and stale-data tests pass. Expand remaining tasks as modules activate.

**Rollback** Mute faulty rule, replay outbox safely and recompute versioned indicators; preserve raw evidence and decisions.

Phase evidence: docs/phase-guides/08-setup.md; docs/evidence/08/; update requirements.csv and CHANGELOG.md.


---

# Phase 09 / Results, parent activation and first live school

**Release / dependency** R1 / V1.0  |  Requires: 02–08

**Accountable disciplines** Education • QA • Security • Coordinator

**Objective** Complete an approved assessment-to-publication cycle and operate one authorised school while later modules unfold.

## Setup and prerequisites

Confirm approval chain, result template, grading, guardian identity, hosting and backup budget; use staging synthetic parallel run first. Establish support contacts, incident plan and legal/privacy sign-off.

## Copy-ready execution prompts

### 09.1  Result engine and access

> Implement configurable subject teacher→class teacher→exam officer→principal review, rejection/return, completeness validation, immutable published snapshots and audited correction versions. Generate branded A4 result/broadsheets, remarks, optional positions, cumulative and nursery reports; protect PDF downloads. Provide student ID/class/term plus high-entropy hashed rate-limited PIN or verified portal account; authenticity QR must not expose private data.

### 09.2  Pilot readiness

> Build verified parent multi-child links and student activation; make published reports accessible and printable, use English/Hausa. Run tenant/security, device/offline, calculation, accessibility, restore and load tests; simulate end-term peak. Reconcile data and train school champions; document consent/authority, processing terms and operational cost.

### 09.3  Controlled rollout

> Only after written approval, deploy reviewed migrations and release flag to first school, import verified data using restricted process and run parallel results. Obtain principal sign-off before official publication. Measure baseline vs actual time, completeness, adoption, support and sync; plan rollback/incident response and schedule subsequent releases around school operations.

## Acceptance and rollback

**Gate** One consenting school completes a verified result cycle, teachers/parents operate independently, security/privacy/UAT and recovery signed off. Do not call it live before evidence.

**Rollback** Freeze publication if incorrect, revert flag/code, keep published snapshots; use controlled correction and restored service, not silent historical rewrites.

Phase evidence: docs/phase-guides/09-setup.md; docs/evidence/09/; update requirements.csv and CHANGELOG.md.


---

# Phase 10 / Staff geofence and attendance assurance

**Release / dependency** R2  |  Requires: 03,05,08

**Accountable disciplines** GIS • Backend • Frontend • Privacy lead

**Objective** Add geographic staff check-in and richer staff-attendance assurance after Phase 05 creates the staff attendance baseline and Phase 07 establishes the authoritative student class-attendance source. Geolocation is separate evidence; it must never create or replace a pupil attendance mark.

## Setup and prerequisites

Enable PostGIS; obtain authorised campus boundary/checkpoint and approved work schedules, retention and notice. Calibrate at actual sites before enforcement.

## Copy-ready execution prompts

### 10.1  Geographic engine

> Create campus polygons/pins, accuracy-aware location checks and configurable radius including requested 3 m strict mode only with supplementary on-site QR/NFC evidence; GPS alone cannot guarantee it. Historical verified clusters flag anomalies, not override approved perimeter. Test boundary, accuracy overlap and suspicious/replayed evidence.

### 10.2  Attendance workflows

> Extend the student class roll from Phase 07 with bulk-present then exception handling, class/subject attendance views and authorised parent notice. Implement staff sign-in/out, schedule/grace/leave, rotating signed checkpoint QR, offline pending capture and server validation, exception/supervisor review and limited location collection at check-in/out. Staff location evidence remains independent of student attendance and student result scores.

### 10.3  MEL integration

> Link verified attendance/punctuality to indicators and alerts; exclude non-working days, authorised leave and unresolved evidence. Test spoof limitations, network loss, false rejection and permission revocation; avoid continuous tracking or automatic discipline.

## Acceptance and rollback

**Gate** Campus calibration and human review approved; inside/outside/uncertain tests pass; offline captures remain pending; no unauthorised coordinate disclosure.

**Rollback** Disable strict enforcement while keeping manual review and audited attendance; correct disputed entries via workflow.

Phase evidence: docs/phase-guides/10-setup.md; docs/evidence/10/; update requirements.csv and CHANGELOG.md.


---

# Phase 11 / National subject catalogue and living curriculum

**Release / dependency** R2  |  Requires: 05,08

**Accountable disciplines** Education lead • Data engineer • Backend

**Objective** Populate a verified, reusable subject and curriculum library for each level, not a hardcoded subject list.

## Setup and prerequisites

Acquire authorised NERDC, Ministry, WAEC/NECO and early-years materials; verify effective editions and distribution rights. Start pilot subjects then expand to all supported subjects/levels; optional international frameworks only with rights and qualified review.

## Copy-ready execution prompts

### 11.1  Catalogue and curriculum ETL

> Design framework→version→reference level→subject→term/week→topic/objective/activity/assessment structure with provenance, licence and effective cohort. Build staged import, validation, reconciliation, review and publication. Distinguish required/elective rules and school display labels; record subject aliases and legacy mappings.

### 11.2  School learning paths

> Allow schools to select frameworks per section, required/elective subjects and science/humanities/commercial/vocational or custom enrichment pathways. Validate required curriculum and selection constraints; link teacher allocations, timetable, assessment and learning records. Cache approved bundles for offline teaching.

### 11.3  Curriculum rotation

> Implement versioned review schedules monthly/termly/annual/manual, authoritative-source change intake, proposals with reasons/evidence, educator approval and effective-date publication. Keep compulsory content distinct from global trend enrichment; never silently replace an active term or claim AI drafts are official.

## Acceptance and rollback

**Gate** Qualified educator verifies pilot subjects and source permissions; curriculum adoption, versioning and offline downloads work; complete catalogue remains tracked until reviewed.

**Rollback** Retain prior approved curriculum and disable disputed version; preserve historical academic records.

Phase evidence: docs/phase-guides/11-setup.md; docs/evidence/11/; update requirements.csv and CHANGELOG.md.


---

# Phase 12 / Academic calendar, timetable and examination scheduling

**Release / dependency** R2  |  Requires: 05,08,11

**Accountable disciplines** Backend • Education • Frontend

**Objective** Create conflict-free schedules and automatically derive teachers’ expected term responsibilities.

## Setup and prerequisites

Collect teaching weeks, holidays, Friday schedule, breaks, rooms/labs, availability, subject periods, workload, double periods, examination constraints and existing schedule data.

## Copy-ready execution prompts

### 12.1  Calendar and constraints

> Build versioned academic calendar with sessions/terms, holidays, events, CA/revision/exam and submission deadlines. Implement deterministic constraint solver with hard clashes and soft preferences, resource/teacher/group limits and infeasibility explanations; allow manual edits with validation.

### 12.2  Publish schedules

> Generate school/class/teacher/student views, exam venues, invigilators and marking deadlines; mobile and print layouts, approved offline downloads, controlled publication and change notifications. Protect unreleased exam content.

### 12.3  Automatic work plans

> Map published curriculum and timetable to lectures, note preparation, assignments, notebook marking and assessment tasks. Reschedule future obligations with versioned adjustments, holidays/cancellations and audit; do not rewrite original evidence or inflate overdue tasks.

## Acceptance and rollback

**Gate** No hard scheduling clashes in representative fixtures; infeasible inputs explained; tasks reconcile with calendar and reschedules; timetables downloadable.

**Rollback** Unpublish draft or revert to previous published schedule; preserve task history and notify affected staff.

Phase evidence: docs/phase-guides/12-setup.md; docs/evidence/12/; update requirements.csv and CHANGELOG.md.


---

# Phase 13 / AI teaching and curriculum intelligence

**Release / dependency** R3  |  Requires: 11–12

**Accountable disciplines** AI engineer • Education • Security

**Objective** Produce age-appropriate learning resources grounded in the approved curriculum with human review and controlled cost.

## Setup and prerequisites

Choose provider adapter after checking model capability, licensing, price and privacy; use approved source retrieval, test corpus, quotas and feature flag. Do not send identifiable child data or confidential exams to unapproved providers.

## Copy-ready execution prompts

### 13.1  Grounded generation

> Implement RAG over approved versions and structured prompts using class level, topic, prerequisites, language, learning outcomes, duration and locally available resources. Generate teacher notes, copyable student notes, schemes, lesson plans, exercises, practical activities, revisions and translations; return citations and draft status.

### 13.2  Assessment and curriculum tools

> Generate question banks, examination drafts, answer keys/rubrics and difficulty distributions aligned to approved objectives. Produce evidence-linked curriculum enrichment proposals for global trends. Teachers and academic reviewers edit/approve before publishing, especially for nursery or confidential exams.

### 13.3  AI governance and cost

> Validate accuracy, age suitability, Hausa quality, hallucination and prompt injection; implement quotas, caching of approved reusable content, source/version tracking, cost limits, fallback to human/manual content, provider switching and audit. AI summaries must use computed facts, not generate metrics.

## Acceptance and rollback

**Gate** Education-reviewed test set passes agreed accuracy/suitability rubric; sources traceable; cost caps and confidential data protections tested; manual teaching works without AI.

**Rollback** Disable AI generation, retain approved materials and revoke compromised provider credentials.

Phase evidence: docs/phase-guides/13-setup.md; docs/evidence/13/; update requirements.csv and CHANGELOG.md.


---

# Phase 14 / Student learning, assignments and CBT

**Release / dependency** R3  |  Requires: 07,11–13

**Accountable disciplines** Frontend • Backend • Education

**Objective** Provide learning experiences appropriate to pre-nursery, nursery, primary, junior and senior levels.

## Setup and prerequisites

Approve age-appropriate UI and safeguarding policies; set file sizes, offline content rights, assessment/CBT rules and device constraints.

## Copy-ready execution prompts

### 14.1  Age-specific learning portal

> Create parent-assisted early-years experiences, guided basic learning and independent upper-level lessons; show assigned subjects, timetable, approved resources, teacher/student notes, progress and downloadable content. Use minimal data and accessibility controls.

### 14.2  Assignments, marking and feedback

> Implement publish/submit/mark/feedback lifecycle for digital and physical work, student notebook marking registers with not-submitted/absent/correction statuses, question bank, CBT with timing and explicit offline policy, digital library and revision. Connect authoritative marking and scores to MEL without duplicating records.

### 14.3  Learning interventions

> Link objectives to comparable assessment outcomes; recommend teacher-reviewed remedial activities and follow-up tests. Protect children’s communications and prevent access to unreleased questions; test partial submissions, retries and feedback visibility.

## Acceptance and rollback

**Gate** Students receive authorised lessons, complete supported work, teachers mark and provide feedback; offline downloaded materials work; no question/record leakage.

**Rollback** Disable affected activity/CBT, retain attempts and submitted evidence; offer approved manual alternative.

Phase evidence: docs/phase-guides/14-setup.md; docs/evidence/14/; update requirements.csv and CHANGELOG.md.


---

# Phase 15 / Parent engagement and notification channels

**Release / dependency** R3  |  Requires: 08–10,14

**Accountable disciplines** Frontend • Backend • Safeguarding

**Objective** Give parents simple, secure visibility into their own children and deliver relevant, privacy-safe school intelligence.

## Setup and prerequisites

Extend verified parent activation; define relationship checks and notification preference/consent, language, quiet hours and optional delivery providers. Check SMS/WhatsApp/email costs and opt-in requirements.

## Copy-ready execution prompts

### 15.1  Parent and student access

> Build multi-child/multi-school authorised switching, published results, attendance, assignments, fee and exam views, downloadable reports, notices and school contact. Verify guardian claims and custody/access changes; no predictable child lookup.

### 15.2  Delivery and alerts

> Implement role-scoped in-app inbox, unread/read, deep links and safe lock-screen text; optional authorised push, email, SMS and WhatsApp adapters, retries, receipts and opt-outs. Parent alerts cover own child’s absence, comparable academic decline/improvement, missing work and results. Digest director/principal summaries in English/Hausa.

### 15.3  Communication safeguards

> Create approved school communication, feedback and escalation channels; prevent public teacher contact/private child exposure; test shared devices, wrong guardian, revoked relationship, delivery failures and stale data. Provide optional audio guidance, not mandatory.

## Acceptance and rollback

**Gate** Parents access only verified children, messages respect preferences and safeguarding, delivery failures observable; mobile usability tested.

**Rollback** Turn off external channel, maintain in-app inbox and audit; revoke relationship and clear future access.

Phase evidence: docs/phase-guides/15-setup.md; docs/evidence/15/; update requirements.csv and CHANGELOG.md.


---

# Phase 16 / Advanced website, media, brand studio and domains

**Release / dependency** R3  |  Requires: 06

**Accountable disciplines** Web • Frontend • DevOps • Security

**Objective** Expand the initial homepage into a no-code independent digital identity for every school.

## Setup and prerequisites

Choose approved template layouts and accessible palette rules; plan path routing, wildcard subdomain architecture and custom domain ownership/TLS checks. Verify Cloudflare product capabilities and costs before enabling.

## Copy-ready execution prompts

### 16.1  No-code content and media

> Build school logo creator/upload, theme/typography, reusable media library, crop/focal point, section placement, slideshow/split/full-width layouts, section ordering, gallery and academic pages, staff profiles, preview mobile/desktop, draft/publish/rollback and child-photo approval. Compress responsive assets; no duplicate upload required for multiple placements.

### 16.2  Documents and public services

> Implement versioned letterhead/document templates, authorised signatures/stamps, safe margins, PDF preview, results/admission/ID/certificate/receipt layout, logo and footer inheritance. Keep issued snapshots. Add prospectus, school visit/enquiry, public QR, announcements, jobs/alumni/feedback as feature flags; aggregated privacy-safe referral metrics.

### 16.3  Domain routing

> Implement tenant hostname lookup, reserved slug checks, canonical URLs, DNS ownership, TLS provisioning and custom-domain revocation. Start /s/{slug}, later school.eduos.example and verified owned domains; test unknown hosts, cache keys, cross-origin login and PWA storage migration. Generate sitemap/social metadata; no private indexing.

## Acceptance and rollback

**Gate** School can independently publish and restore site/brand/doc versions; media safe; domain routing and private access pass isolation tests.

**Rollback** Unpublish content, switch canonical route or detach custom domain; retain domain history, issued documents and offline migration plan.

Phase evidence: docs/phase-guides/16-setup.md; docs/evidence/16/; update requirements.csv and CHANGELOG.md.


---

# Phase 17 / Finance and optional school administration

**Release / dependency** R3  |  Requires: 05–06,09

**Accountable disciplines** Backend • Data engineer • Finance lead

**Objective** Add optional administrative modules without disrupting academic core or forcing every school to adopt them.

## Setup and prerequisites

Approve fee policy, payment provider, receipt templates, finance roles, reconciliation and refund rules. No real transactions until authorised and sandbox tests pass.

## Copy-ready execution prompts

### 17.1  Fees and verified payments

> Implement fee schedules, invoices, ledger entries, manual transfer review, provider webhook signature verification, idempotency, reconciliation, receipt, reversals and outstanding balances. Never trust browser payment confirmation. Define separation of duties and audited adjustments; optional application fee links to admission.

### 17.2  Administration and documents

> Expand admission exam/interview, offer letter, waiting list, external adapter/import, staff records, certificates, transcripts and alumni. Use versioned templates, verified IDs and protected file access.

### 17.3  Optional modules

> Implement library lending, inventory, transport and hostel as separate feature-flagged slices, each with role access, data integrity and safeguarding tests. Only activate needed modules; link reporting to authoritative events and avoid blocking results.

## Acceptance and rollback

**Gate** Finance balances reconcile, duplicate webhook safe, receipt reflects verified transaction; optional module tests and explicit school activation.

**Rollback** Disable payments or optional flag, reconcile ledger and use authorised reversals; never delete transaction history.

Phase evidence: docs/phase-guides/17-setup.md; docs/evidence/17/; update requirements.csv and CHANGELOG.md.


---

# Phase 18 / Commercial multi-school operations

**Release / dependency** R4  |  Requires: 09,16–17 (as needed)

**Accountable disciplines** Product • DevOps • Support • Finance

**Objective** Move from one proven pilot to repeatable multi-school adoption and sustainable operations.

## Setup and prerequisites

Collect pilot evidence and actual cost per school/student, support needs and procurement constraints. Obtain authorisation for new paid services, plans and contracts.

## Copy-ready execution prompts

### 18.1  Commercial control plane

> Implement central tenant lifecycle, independent school groups, plan/feature configuration, quotas, usage metering, onboarding analytics, restricted support and institutional export/offboarding. Avoid hardcoded prices; support community/pro/enterprise/government proposals only after validation.

### 18.2  Scale and support

> Onboard additional consenting schools with repeatable wizard and training; use canary feature flags, migration rehearsal, monitoring, help centre, ticketing and incident escalation. Measure retention, activation, support cost, operational savings and accessibility.

### 18.3  Capacity and economics

> Load-test realistic concurrent teacher activity/result peaks, tune indexes/pagination/connection pools and outbox workers, budget DB/storage/egress/backup/email/AI. Decide infrastructure upgrades using measured load, not free-tier promises; maintain data portability and contractual exit plan.

## Acceptance and rollback

**Gate** Multiple schools operate independently, support and cost model evidenced, isolation and performance tests repeated; business terms approved.

**Rollback** Pause onboarding, throttle noncritical usage, scale with approval or revert flags; preserve data/export rights.

Phase evidence: docs/phase-guides/18-setup.md; docs/evidence/18/; update requirements.csv and CHANGELOG.md.


---

# Phase 19 / Government MEL, GIS and interoperability

**Release / dependency** R4  |  Requires: 10–12,18

**Accountable disciplines** GIS • Data engineer • MEL • Government liaison

**Objective** Offer secure state/LGA education intelligence that complements existing EMIS and operational platforms.

## Setup and prerequisites

Obtain legal authority and data-sharing agreement; assess existing state/national systems and available interfaces, define jurisdiction mappings, school identifiers and minimum data.

## Copy-ready execution prompts

### 19.1  Jurisdiction and reporting

> Implement ministry/SUBEB/secondary board/LGEA scoped access, aggregate-first dashboards and drill-down school→section→class→subject→teacher only where lawful. Provide disaggregated reporting with suppression of small cells as appropriate, data quality/freshness and comparative indicators.

### 19.2  GIS and interventions

> Build school mapping, staffing gaps, infrastructure/water/electricity/lab inventory, accessibility analysis with documented assumptions, geographic resource allocation and approved project monitoring. Generate evidence-based alerts and intervention follow-up, never publicise sensitive child locations.

### 19.3  Interoperability and procurement

> Implement approved EMIS import/export adapters, schemas and mapping/reconciliation, versioned APIs and OneRoster-aligned exchange where applicable. Test idempotent ingestion, audit and legal scope. Prepare evidence-based pilot proposal, implementation budget, SLA, privacy/security and procurement documents; do not claim official integration or approval before verification.

## Acceptance and rollback

**Gate** Authorised jurisdiction tests, GIS data/source quality, reconciliation and agreement passed; government demo uses synthetic or explicitly authorised data.

**Rollback** Disable connector/report access, revoke credentials, preserve audit and reconcile data before re-enabling.

Phase evidence: docs/phase-guides/19-setup.md; docs/evidence/19/; update requirements.csv and CHANGELOG.md.


---

# Phase 20 / Advanced intelligence, enterprise assurance and continuity

**Release / dependency** R4 / continuous  |  Requires: 08–19 as enabled

**Accountable disciplines** Security • DevOps • QA • MEL • Data science

**Objective** Validate predictive intelligence only when evidence permits, and maintain production quality over the product lifecycle.

## Setup and prerequisites

Use historical, comparable and authorised data; define operational SLOs, recovery objectives, risk and bias review, incident contacts and independent testing budget.

## Copy-ready execution prompts

### 20.1  Predictive and prescriptive analytics

> Assess data sufficiency and bias before building any early-warning model. Define outcomes, leakage-safe train/test splits, calibration, false positives, drift and subgroup evaluation; compare with transparent rules. Use human-reviewed recommendations, no automatic grading, punishment or permanent labels. Maintain model versions and disable if unreliable.

### 20.2  Independent hardening

> Run threat modelling, penetration test, dependency/license/secret audits, tenant/role negative tests, accessibility, browser/physical device and load checks. Validate encrypted backups, restore RPO/RTO, monitoring, incident drills, retention/deletion and export. Apply WCAG/OWASP/ISO principles without unsupported certification claims.

### 20.3  Release and operations

> Implement CI promotion, signed-off migration rehearsal, staging/canary flags, compatible API/cache upgrades, support runbook, post-release monitoring and rollback/forward fix. Track each requirement and incident to evidence; update guides, training and government/commercial readiness continuously.

## Acceptance and rollback

**Gate** Independent assurance findings resolved or explicitly accepted; recovery tested; prediction disabled unless validated; operational owner accepts service and ongoing controls.

**Rollback** Disable model/feature, revert compatible code and recover data via tested plan; notify affected institutions under approved incident procedure.

Phase evidence: docs/phase-guides/20-setup.md; docs/evidence/20/; update requirements.csv and CHANGELOG.md.


---

# Appendix A / Data engineering & MEL specification

Data lineage: source record → validated domain event → indicator calculation → versioned snapshot → alert/intervention → reviewed outcome. Store timestamps in UTC; show school-local dates and term calendar. Use decimal scoring, effective-dated assignments and policy versions.

| Domain | Key records / integrity |
| --- | --- |
| Tenancy | institutions, memberships, roles, grants, flags, domains, audit_events |
| Onboarding | invitations, redemptions, setup_progress, enrolment_policies, staff_requests |
| Academics | sections, classes, arms, sessions, terms, subject_versions, student_enrolments, teacher_assignments, guardians |
| Assessments | assessment_versions, score_cells, score_revisions, marking_records, results, result_versions, approvals |
| MEL / alerts | tasks, task_evidence, indicator_definitions, snapshots, interventions, outbox, alerts, deliveries, escalations |
| Other domains | curriculum_versions, schedules, attendance, lessons, submissions, applications, invoices, payments, media, documents, sync_operations |

## Indicator reference examples

| Measure | Formula / exclusion |
| --- | --- |
| Due completion | Verified completed obligations due ÷ eligible obligations due. Not due or no denominator = N/A. |
| Term remaining | Approved term deliverables minus eligible completed deliverables; keep units separate. |
| Marking completion | Marked eligible submissions ÷ eligible submissions received; distinguish not submitted. |
| Score completeness | Valid recorded scores or approved exceptions ÷ required eligible cells. Zero is recorded; blank is missing. |
| Timeliness | Eligible tasks completed on time ÷ eligible tasks due; preserve original and approved revised dates. |
| Learning change | Comparable assessment result minus baseline in percentage points; disclose cohort, scale and coverage. |

Always show data freshness, sample size, confidence/completeness, target version, exceptions and verification type. Avoid comparing incompatible age groups or raw scores across different tests. Do not infer teacher causation from student performance alone.


---

# Appendix B / Production acceptance and DevOps

| Check | Proposed gate / evidence |
| --- | --- |
| Authentication and access | All negative tenant, role, storage, RPC and revoked-access tests pass; independent review. |
| Assessment correctness | 100% of agreed test fixtures reconcile to approved calculations; no silent overwrite. |
| Offline | No duplicate accepted operations; ≥99% successful sync under controlled conditions, failures visible/recoverable; test phone reboot and browser storage eviction. |
| Usability | Target ≥95% parent result task completion, ≥90% teacher adoption, basic setup ≤30 min, 30-student attendance ≤60 s after attendance release. |
| Alerts | Target online confirmed enrolment notice ≤5 s under normal test conditions; delayed/offline notices labelled and eventually reconciled. |
| Recovery | Proposed pilot RPO ≤24 h and RTO ≤8 h, tighten by contract; tested database and media restore; backup/retention budget approved. |
| Performance | Measure p95 latency and error rate under expected term-end concurrency; agree capacity target before launch. |
| MEL | Target ≥95% assessment reporting completeness and 70% reduction in preparation time versus measured baseline; actual outcomes recorded. |

## Deployment runbook

Review PR and migration compatibility; run CI; backup DB/media; restore-test staging; rehearse migration and synthetic smoke test; obtain sign-off; deploy in approved window; enable canary school flag; monitor errors, sync backlog, outbox retries, latency and result integrity. If failure: disable flag or rollback compatible code; preserve drafts; use forward fixes or tested restore only with incident approval. Document event and communicate with affected school.

## Security and privacy baseline

Conduct data protection impact review under Nigeria Data Protection Act 2023 and applicable guidance; verify lawful processing, guardian authority, hosting/transfers, retention, rights and incident obligations. Use WCAG 2.2 AA and OWASP ASVS as engineering targets, ISO/IEC principles as guidance; no certification implied. Do not collect continuous staff locations or publicise identifiable child records.


---

# Appendix C / Step handoff and corrective prompts

## End-of-step report (copy-ready)

> Review the completed step against its requirements and gate. Provide: release/branch, changed files, migrations, exact commands and outputs, test counts, security and accessibility checks, manual acceptance outstanding, requirements IDs and status, evidence paths, setup guide, rollback and next dependency. Identify unverified claims and stop at failed critical gates. Update documentation and traceability before requesting approval.

## QA / security review prompt

> Act as an independent reviewer, not the implementer. Inspect the diff, schema policies, auth scopes, files, offline behaviour, logs, input validation and tests. Try negative cross-school/role and concurrency cases using synthetic data. Recompute critical formulas independently. Document severity, reproduction steps and remediation tests. Do not mark a feature accepted without evidence and reviewer approval.

## Data engineering review prompt

> Audit the canonical records, keys, effective dates, versioning, lineage, idempotency and migration plan. Reconcile row counts and duplicates, detect invalid marks and stale data, confirm indicator denominators and exceptions. Produce a data dictionary, validation results, source-to-target mapping and recovery plan. Keep personal data out of evidence.

## Release / incident prompt

> Check accepted gate and explicit deployment approval. Review backup and restore evidence, migration compatibility, environment secrets and rollback strategy. Deploy only to the authorised target, smoke-test critical flows and monitor. On failure, stop rollout, preserve pending records, notify owner and propose reversible remediation. Record actual actions and evidence.

## Coordinator prompt

> Produce a weekly phase review: accepted requirements, blockers, dependencies, risk owners, school feedback, cost exposure and next approved work. Prioritise first-school results/MEL readiness; do not expand optional scope at the expense of security or correctness.


---

# Appendix D / Reference and decision register

The conversation and earlier requirements register are the product source. The seed register in the Work kit preserves prior requirement IDs but resets all statuses and maps them to the new phase sequence. No source code from earlier releases is included. The following are verification starting points, not claims that the latest services or prices have been checked in this document.

| Reference | Implementation use |
| --- | --- |
| NERDC — https://nerdc.gov.ng/ | Approved national curricula; verify current edition, cohort and rights. |
| Federal Ministry — https://education.gov.ng/ | National requirements and education data interoperability. |
| WAEC / NECO — https://www.waecnigeria.org/ ; https://neco.gov.ng/ | Applicable exam syllabuses and rules. |
| NDPC — https://ndpc.gov.ng/ | Nigeria data protection obligations and current guidance. |
| Supabase — https://supabase.com/docs | Auth, RLS, database/storage, local CLI and backup details. |
| Cloudflare — https://developers.cloudflare.com/ | Hosting, Workers, DNS, custom domains and pricing constraints. |
| MDN — https://developer.mozilla.org/ | PWA/service workers and browser support. |
| OWASP — https://owasp.org/www-project-application-security-verification-standard/ | Security acceptance reference. |
| W3C — https://www.w3.org/TR/WCAG22/ | Accessibility target. |
| 1EdTech — https://www.1edtech.org/standards/oneroster | Roster and grade interoperability where applicable. |

## Decisions to confirm

Actual school/pilot consent; precise class mappings and grade rules; curriculum licensing; approved identity verification channels; public domain ownership; infrastructure budget; data retention and security obligations; school and government reporting access; target device and performance baselines.

The proposed stack may be refined through an approved architecture decision record. Do not claim every feature is unique, every school can operate free forever, or a government will purchase the product. The plan is a development specification, not a completed application.
