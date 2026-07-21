# Project State

**Repository status:** BatallaOS architecture and EPIC-001 quality foundation are established. Role-specific office homes, invitation-based office provisioning, and the first tightly scoped client-portal slice are implemented. The repository is not a finished law-office operating system. The first complete legal-office workflow, Phase 1A, remains the immediate functional priority.

## Authoritative product scope

BatallaOS is the complete digital operating system for Batalla & Associates. It is not merely a CRM, website, dashboard, or AI chatbot.

The binding references are:

- `docs/BATALLA_OS_MASTER_ARCHITECTURE.md`
- `docs/27_BATALLA_OS_MASTER_ARCHITECTURE.md`
- `docs/28_OLD_SCHOOL_USER_EXPERIENCE_CONTRACT.md`
- `docs/29_PAPER_FIRST_ADOPTION_PLAN.md`
- `docs/implementation-reports/BATALLA_OS_PROGRAM_STATUS.md`
- `docs/implementation-reports/PHASE_1A_EXECUTION_CONTRACT.md`

All 23 modules, the Case Management Core, physical/digital folder synchronization, print-first role-specific workflows, Executive Command Center, Dan's Desk, six-phase roadmap, strict legal approval, and controlled AI boundaries remain required.

## Implemented now

- Next.js public website shell and protected dashboard shell.
- Supabase SSR authentication foundation.
- Firm tenancy and membership roles.
- Invitation-based office-user provisioning for attorneys and staff, including exact-email activation, server-controlled role/workspace assignment, resend/revoke controls, and AAL2 enforcement for privileged invitations.
- Password and secure-email-link office sign-in; a matching pending invitation is claimed only after the exact email is authenticated.
- First client-portal slice: separate client login, exact-email matter grants, access-pending state, revocation, safe matter cards, and append-only client/office message threads.
- Client-portal isolation that keeps clients outside firm membership and denies access to internal matter rows, tasks, notes, billing records, evidence and unshared documents.
- Office-side client-portal control for approving one matter at a time, resending links, revoking access, and replying to active portal threads.
- Public inquiry and consultation request submission, including a random caller-facing inquiry reference, retry-safe idempotency, review-draft consent version, immutable original inquiry fields and request-correlated audit insertion.
- Service-only inquiry mutation with a private database-backed five-per-15-minute source bucket keyed by a server-side HMAC; raw client addresses are not stored and the honeypot remains silent.
- Basic inquiry and consultation queues.
- Basic CMS table and list screen.
- Initial contact, matter, matter-member, party, task, document, document-version and audit schemas.
- Initial RLS and private matter-document storage policies.
- Explicit Data API grants constrained by RLS.
- Vitest and React Testing Library configuration.
- Unit validation tests, inquiry component test and public inquiry server-route integration tests.
- Playwright public-site smoke test and configuration.
- Supabase local configuration and pgtap firm/matter/portal isolation tests.
- GitHub CI jobs for lint, strict TypeScript, unit tests, production build, local Supabase/RLS tests and Playwright, with downloadable build and database failure logs.
- Canonical BatallaOS master architecture and mandatory agent reading order.
- EPIC-004 slice 1 role-home implementation: server-controlled Executive Command Center, Dan's Desk and Secretary Quick Desk presentations, persona-separated navigation, RLS-filtered counts and automated presentation/non-escalation tests. Observed usability evidence remains required.

## Update 2026-07-21 — Conflict decision integrity and recommendation lifecycle

The Phase 1A intake → conflict-review vertical slice is implemented in code (intake detail, party capture, conflict candidate search, Dan's recommendation, lawyer decision, consultation scheduling), further along than earlier sections of this document imply. This update hardens two integrity gaps against the Phase 1A Execution Contract:

- **The final conflict decision is now append-only.** `conflict_decisions` is an immutable ledger: recorded rows cannot be updated or deleted (RLS insert-only policy plus hard triggers), and once a terminal `clear`/`block` exists no further decision may be recorded. A non-terminal `request_info` may still be followed by a later `clear`/`block`, which the previous single-row constraint made impossible.
- **Dan's recommendation now enforces its full lifecycle at the database.** The five states — Draft, Ready for Atty. Batalla, Returned for Clarification, Accepted, Superseded — are gated by triggers: `returned`/`accepted`/`superseded` are lawyer-only regardless of UI path or personalized title, invalid transitions are rejected, and an accepted recommendation is locked. Accepting a recommendation never satisfies the final conflict-decision gate.

Migration: `202607210018_phase1a_decision_and_recommendation_lifecycle.sql`. Verification: ESLint, strict TypeScript and unit tests (including the new `recommendation-lifecycle` suite) pass locally; the new `phase1a_decision_immutability` pgtap suite is written but runs only in CI/Docker and has not been executed locally. Observed browser usability of the review screen remains required and is not claimed complete. (Merged in PR #12; verified green in CI including the pgtap suite.)

- **Consultation scheduling is now blocked until clearance at the database.** Double-booking was already prevented by a trigger, but the "blocked until conflict clearance" gate lived only in the `scheduleConsultation` action. Because `intake.status` is writable by any intake editor (including the legal secretary), the gate now keys off the immutable, lawyer-only `clear` conflict decision instead: `require_conflict_clearance` (migration `202607210019`) rejects any consultation insert for an intake without a recorded `clear` decision. The server action was updated to match and now also permits rescheduling after a cancellation. The `phase1a_consultations` pgtap suite gains negative tests proving a `cleared` status alone, or a non-clearing `request_info` decision, does not permit scheduling. Runs in CI/Docker; not executed locally. (Merged in PR #13; verified green in CI.)

- **The intake status state machine is now enforced at the database.** Intake status was set directly by server actions with no guard, so an intake editor could jump to an illegal status (e.g. straight to `converted`, or reactivate a `rejected` intake). Migration `202607210020` adds `enforce_intake_transition`, a `BEFORE UPDATE` trigger validating the implemented machine (`pending → conflict_review → cleared|rejected → consultation_scheduled → converted`, with `rejected`/`converted` terminal). Initial status stays unguarded on `INSERT` so fixtures and data migrations can seed rows. `recordConflictDecision` now validates the transition before writing the immutable decision. A shared TS helper (`src/lib/validation/intake.ts`) mirrors the SQL for UI/action pre-checks and unit tests; a `phase1a_intake_state_machine` pgtap suite covers allowed and blocked transitions. The implemented enum is a subset of the target machine in `23_STATE_MACHINES_AND_NUMBERING.md`; expanding it is tracked as OPEN-023 in the Decision Register. Runs in CI/Docker; not executed locally.

- **The intake/conflict print packet now carries the full required packet identity.** Per the Phase 1A Execution Contract, `intakes/[id]/print` now shows the public reference (from the linked inquiry) alongside the separate internal intake reference, the client/prospect name, current status and next owner (derived from the enforced state machine), the preparer and intake owner/reviewer, the recommendation author and status, the authorized final decision-maker shown separately from the recommendation author, a confidentiality label, the version/print timestamp, and a running per-page footer with record identity and a CSS `counter(page)` page number. Staff display names are resolved from the accepted office invitation (the same source the team screen uses), avoiding a change to the self-only `profiles` policy. UI-only change verified by lint/typecheck/unit/build; browser print-fidelity (page counters render in Chromium) still needs an observed check.

## Verification status

Externally verified in GitHub CI:

- ESLint.
- Strict TypeScript.
- Unit tests.
- Next.js production build.
- Supabase migrations.
- PostgreSQL pgtap/RLS suite, including office invitation activation and cross-client portal isolation.
- Playwright public smoke test.

## Immediate functional priority: Phase 1A

The repository must next deliver this full workflow:

`Public inquiry → staff review → party capture → conflict warning → senior-associate recommendation where assigned → lawyer decision → consultation scheduling`

Required missing parts include:

- creation of the separate internal intake/matter reference and its link to the implemented random public inquiry reference;
- detailed intake screen and ownership;
- adverse-party, organization, alias and relationship capture;
- referral channel and authorized referrer/introducer attribution with provenance;
- conflict candidate search and visible match reasons;
- Data-backed Dan recommendations, permission-scoped relationships/referrals, hearings, knowledge and printing behind the new distinct Dan's Desk;
- visibly attributed Dan recommendation with revision/status history, separate from final lawyer decision;
- lawyer-only append-only decisions;
- controlled inquiry state transitions;
- scheduling blocked until clearance;
- lawyer double-booking protection;
- printable intake, conflict, recommendation and consultation packets;
- Executive Command Center decision and waiting-client queues;
- complete validation, audit, RLS, browser and rollback evidence;
- negative authorization proof that personalized titles, professional influence, referral ownership and dashboards do not change contact/matter access or approval authority.

## Security work in progress

EPIC-002 is partially implemented through exact-email invitation claiming, role/workspace assignment, privileged-invite AAL2 enforcement and permanent-user RLS guards. Complete MFA enrollment/enforcement, suspension, offboarding, device/session administration and immediate session revocation remain unfinished. These controls support the product but do not substitute for Phase 1A.

## Present but incomplete

- Contacts: read-only list; no full CRUD, relationships, duplicate merge or conflict search.
- Matters: read-only list; no creation wizard, details workspace, chronology or lifecycle.
- Tasks: read-only list; no mutation, reminders, dependencies or deadline history.
- Documents: schema and policy foundation; no upload/version/download/share UI.
- CMS: list foundation; no approval and publishing workflow.
- Security: invitation and policy foundations exist; no complete MFA enrollment, user suspension, offboarding, device, session, export or incident UI.
- Client portal: exact-email matter grants, safe matter cards and append-only messaging are implemented; document sharing, acknowledgments, client requests, appointments, notification delivery, attachment quarantine and complete portal administration remain unimplemented.
- Executive Command Center: role-specific home and RLS-filtered attention counts are implemented; the final conflict-decision queue, hearing preparation, print packet and monthly report remain unimplemented.
- Dan's Desk: role-specific presentation, assigned-case/work counts and persona-separated navigation are implemented; recommendation records, permission-scoped relationship/referral follow-up, knowledge, hearing and print workflows remain unimplemented.
- Secretary Quick Desk: the separate guided home and intake/appointment entry points are implemented; scanning, call log, packet printing and physical-folder finding remain unimplemented.
- Paper-first adoption: EPIC-004 slice 1 is implemented; printing, scanning, physical-folder tracking, one-page guides, observed staff pilot and paper/digital reconciliation remain unimplemented.

## Not implemented yet

- Complete MFA enrollment/enforcement, suspension, offboarding and immediate session revocation.
- Complete cross-module audit/request-correlation service and audit viewer beyond the inquiry insertion correlation now implemented.
- Complete structured intake and conflict checking.
- Matter workspace and matter-level team administration.
- Physical folder QR/location/movement tracking.
- Hearings, events, deadlines, reminders and office calendar.
- Document vault, evidence chain, OCR, templates, packet generation and e-signature.
- Complete portal document sharing, acknowledgments, client requests, attachments and appointments.
- Timekeeping, expenses, retainers, billing, receipts and payment reconciliation.
- Internal knowledge, office memory and controlled production AI.
- Operational, management and reputation reports.
- Full module-level automated test coverage, backup restoration drill and penetration test.

## Meaning of this repository

The repository contains the BatallaOS construction manual, a tested technical foundation, and partial implementation slices.

A form, table, schema, documentation page, dashboard card, personalized title or isolated security feature is not a completed BatallaOS module. Completion requires the end-to-end workflow, validation, authorization, audit behavior, printable output where applicable, observed role usability, error states, tests, documentation, deployment evidence, and safe rollback required by the repository Definition of Done.
