# Project State

**Repository status:** BatallaOS has a deployed and tested technical foundation, role-specific office homes, exact-email office provisioning, a matter-scoped client portal, the implemented Phase 1A intake-to-consultation workflow, paper-folder custody tracking, an assisted Scan and File station, and a fail-closed private-document pipeline. A real private ClamAV worker and attested container image now exist in source, but the scanner is not operational until the image is deployed on a persistent private host. The immediate priority is that private-host deployment, observed role usability, credential hardening, and complete synthetic browser proof before any real client information is introduced.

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

## Implemented and deployed now

### Platform and security foundation

- Next.js public website and protected office/client shells.
- Supabase SSR authentication, Postgres, RLS and private Storage.
- Firm tenancy, membership roles and presentation-only workspace profiles.
- Exact-email office invitations with server-controlled roles/workspaces, resend/revoke controls and privileged-invite AAL2 enforcement.
- Password and secure-email-link office sign-in.
- Permanent-user RLS guards and explicit Data API grants constrained by RLS.
- GitHub CI for lint, strict TypeScript, unit tests, production build, local Supabase migrations/pgTAP/RLS and Playwright public and authenticated-role tests.
- Vercel production deployment tied to `main`.

### Role-specific office homes and pilot guides

- Executive Command Center for the managing partner.
- Dan's Desk for the associate role.
- Secretary Quick Desk for the legal-secretary role.
- Persona-separated navigation and RLS-filtered metrics.
- Workspace profile affects presentation only and is not used for authorization.
- Role-specific one-page guides for Atty. Batalla, Dan, the secretary, standard office users and clients.
- Printable observed-pilot checklists with authority boundaries, normal routines, stop rules, success evidence, timing and follow-up fields.
- Build SHA and generation timestamp on printed pilot guides.

### Client portal

- Separate client login with password or secure email link.
- Exact-email, revocable, one-matter access grants.
- Safe portal matter cards and append-only client/office messaging.
- Client isolation from firm membership, internal matters, tasks, notes, billing, evidence, paper-folder custody and unshared documents.
- Office-side portal administration for grants, revocation and messaging.
- Client-specific portal pilot guide.

### Public inquiry and Phase 1A workflow

- Public inquiry and consultation-request submission.
- Random caller-facing inquiry reference separate from internal intake/matter references.
- Retry-safe idempotency, consent versioning, immutable original inquiry fields and request-correlated audit insertion.
- Private database-backed public-submission rate limiting keyed by a server-side HMAC; raw client addresses are not stored.
- Inquiry queues, intake detail, party capture, aliases, conflict candidate display, Dan recommendation, final lawyer decision and consultation scheduling.
- Recommendation lifecycle enforced at the database: `draft`, `ready_for_review`, `returned`, `accepted`, `superseded`.
- Append-only conflict decisions with lawyer-only insertion and terminal-decision enforcement.
- Intake state machine enforced at the database.
- Consultation scheduling blocked until an authoritative append-only `clear` decision exists.
- Lawyer double-booking protection.
- Printable intake/conflict packet identity with Chromium-verified `Page N of M` output.

### Physical folder custody

- Matter-scoped physical-folder registry with stable folder code and volume number.
- Cabinet, drawer and shelf location tracking.
- Controlled registered, relocated, checked-out, returned, missing, found and archived transitions.
- Holder and expected-return tracking.
- Append-only movement history and named audit events.
- Authenticated local QR folder covers; no folder identity is sent to a public QR-generation service.
- Secretary Quick Desk Find Folder route and printable cover/movement slip.

### Matter and document foundation

- Contact, matter, matter-membership, party, task, document, document-version, audit and portal schemas.
- Initial matter list and matter workspace routes.
- Private signed uploads to Supabase Storage.
- Matter-scoped storage paths.
- PDF, DOCX, JPG, PNG and TXT allowlisting with a 25 MB limit.
- Extension/MIME matching, file-signature inspection, server-side size verification and SHA-256 calculation.
- Atomic document/version finalization and named audit events.
- Short-lived audited signed downloads.
- Downloads blocked until checksum verification and malware status are both cleared.
- Secretary Scan and File station with paper-folder confirmation, visual/text preview, classification, exact SHA-256 duplicate warning and retry-safe capture identity.
- Captured versions remain quarantined and enqueue a private scan job.

### Private malware scanner implementation

- Real private ClamD `INSTREAM` worker code.
- Service-role-only job claims with worker identity, lease token and stale-worker rejection.
- Exact private-object download and SHA-256 verification before scanning.
- Verified `clean`, `infected` and `error` completion paths with engine and definition evidence.
- Database-computed report hashes, append-only scan events and named audit events.
- Hardened private Docker Compose stack with ClamD isolated from the public network.
- GHCR image publication using immutable commit tags and GitHub provenance attestation.
- Production runbook requiring an immutable image digest, root-owned host secrets and synthetic clean/EICAR acceptance proof.
- **Operational limitation:** no persistent private scanner host has been provisioned or validated yet. Until that happens, every uploaded version remains quarantined and unavailable.

### Non-live integrations contained

- Microsoft Calendar and DocuSign placeholder effects are disabled.
- The UI does not manufacture connection records, events, envelopes or completion claims.
- Historical mock/demo records are labeled as non-live.

## Production verification status

Externally verified in GitHub CI:

- ESLint.
- Strict TypeScript.
- Unit tests.
- Next.js production build.
- Supabase migrations.
- PostgreSQL pgTAP/RLS suites, including office invitation activation, cross-client isolation, recommendation transitions, conflict-decision immutability, consultation clearance, intake state transitions, physical-folder custody, retry-safe document capture, scanner leases and scan-result privilege boundaries.
- Playwright public-site smoke tests.
- Authenticated desktop/mobile role-home, paper-folder, Scan and File, client isolation and role-guide tests against the local Supabase fixture.
- Private scanner container build and immutable-image publication workflow.

Runtime-verified in production with synthetic identities and RLS active:

- Managing-partner authentication and Executive Command Center data.
- Associate authentication and Dan's Desk data.
- Legal-secretary authentication and Secretary Quick Desk data.
- Client authentication, exactly one portal matter card and zero direct internal matter/task visibility.
- Dan recommendation creation and submission.
- Lawyer recommendation acceptance.
- Separate append-only `clear` conflict decision.
- Intake transition to `cleared`.
- Consultation insertion through the database clearance gate.
- Intake transition to `consultation_scheduled`.
- Physical-folder registration through the controlled secretary RPC for synthetic matter `PILOT-2026-001`.
- Synthetic checkout to Atty. Batalla and return to `Cabinet A / Drawer 2 / Pilot files`.
- Three named physical-folder audit events: registered, checked out and returned.
- Client role sees zero physical-folder rows under production RLS.
- Current Vercel production aliases resolve to the latest `main` deployment and public/login routes return HTTP 200.

See:

- `docs/implementation-reports/PILOT_001_RUNTIME_EVIDENCE.md`
- `docs/implementation-reports/PILOT_002_PAPER_FIRST_PRODUCTION_EVIDENCE.md`

## Immediate priority: pilot hardening and observed usability

The next release slice is not another broad module expansion. It must prove that the existing core works for real office behavior.

Required next work:

1. Provision a persistent private Linux/Docker host for the attested scanner image; keep the Supabase service-role secret only on that host.
2. Run and record the synthetic harmless-file and EICAR acceptance sequence: pending → verified clean/downloadable and infected/permanently blocked.
3. Human-observed browser sign-in for Atty. Batalla, Dan, the secretary and the synthetic client on mobile and desktop.
4. Human completion of the Phase 1A steps through the UI, including print output, folder finding, checkout/return and Scan and File.
5. Negative browser tests for direct unauthorized URLs and cross-role navigation leakage in the deployed production environment.
6. Rotate the shared pilot password to individual credentials and complete MFA enrollment/enforcement before any real client information is introduced.
7. Complete suspension, offboarding, device/session administration and immediate session revocation.
8. Record accurate release notes, rollback steps, scanner-host recovery and cleanup instructions for synthetic pilot data.

## Present but incomplete

- **Contacts:** list and intake-party capture exist; full CRUD, relationship management, duplicate merge and mature conflict search remain incomplete.
- **Matters:** list, scoped access and initial workspace routes exist; full creation wizard, chronology, lifecycle and team administration remain incomplete.
- **Tasks:** list and assignments exist; complete mutation, reminders, dependencies and deadline history remain incomplete.
- **Documents:** private upload, integrity checks, retry-safe capture, quarantine, scanner worker code and download gates exist; the private scanner host, OCR, sharing, acknowledgments, templates and mature evidence workflows remain incomplete.
- **CMS:** list foundation exists; approval and publishing workflow remain incomplete.
- **Security:** invitation and RLS foundations exist; complete MFA enrollment/enforcement, suspension, offboarding, device/session administration and immediate session revocation remain incomplete.
- **Client portal:** matter cards, messaging and portal guide exist; client document sharing, requests, appointments, notifications, attachment quarantine and full portal administration remain incomplete.
- **Executive Command Center:** core attention metrics and role guide exist; full hearing preparation, print center and monthly reporting remain incomplete.
- **Dan's Desk:** assigned cases, assigned tasks, conflict-review counts and role guide exist; relationship/referral follow-up, knowledge, hearing and broader print workflows remain incomplete.
- **Secretary Quick Desk:** inquiry and appointment queues, folder finding, folder movement, Scan and File and role guide exist; call log and broader packet center remain incomplete.
- **Paper-first adoption:** intake printing, folder custody, QR covers, Scan and File and one-page guides exist; observed staff pilot and systematic paper/digital reconciliation remain incomplete.

## Not implemented or not operational yet

- Complete MFA enrollment/enforcement, suspension, offboarding and immediate session revocation.
- Complete cross-module audit/request-correlation service and audit viewer.
- Full matter chronology, events, deadlines, reminders and office calendar.
- Operational private scanner host and completed clean/EICAR production acceptance evidence.
- OCR, mature evidence chain, templates and broader packet generation.
- Live calendar and e-signature providers with verified webhooks.
- Complete portal document sharing, acknowledgments, client requests, attachments and appointments.
- Timekeeping, expenses, retainers, billing, receipts and payment reconciliation.
- Internal knowledge, office memory and controlled production AI.
- Operational, management and reputation reports.
- Backup restoration drill and penetration test.

## Meaning of this repository

The repository contains the BatallaOS construction manual, a tested technical foundation, deployed workflow slices and production pilot evidence.

A form, table, schema, documentation page, dashboard card, personalized title or isolated security feature is not a completed BatallaOS module. Completion requires the end-to-end workflow, validation, authorization, audit behavior, printable output where applicable, observed role usability, error states, tests, documentation, deployment evidence and safe rollback required by the repository Definition of Done.
