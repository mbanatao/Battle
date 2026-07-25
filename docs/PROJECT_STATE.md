# Project State

**Repository status as of 2026-07-23:** BatallaOS has a deployed and tested technical foundation; personalized office homes for Atty. Batalla, Dan and the secretary; a working Phase 1A inquiry-to-consultation slice; paper-folder custody; assisted Scan and File capture; secretary call/callback handling; a matter-scoped client portal; MFA enrollment; account suspension/restoration; and signed-in session controls. The next program is not broad module expansion. It is the approved personalized paper-first correction defined in `31_PERSONALIZED_PAPER_FIRST_MASTER_PLAN.md`.

A real private ClamAV worker and attested container image exist in source, but document scanning is not operational until that image is deployed on a persistent private host and passes clean/EICAR acceptance. No real client information may be introduced before the remaining security, scanner, observed-usability and recovery gates pass.

## Authoritative product scope

BatallaOS is the complete public website and private digital operating system for **Batalla & Associates, Law & Business Offices**. It is not merely a CRM, website, dashboard or AI chatbot.

Binding references include:

- `docs/BATALLA_OS_MASTER_ARCHITECTURE.md`;
- `docs/27_BATALLA_OS_MASTER_ARCHITECTURE.md`;
- `docs/28_OLD_SCHOOL_USER_EXPERIENCE_CONTRACT.md`;
- `docs/29_PAPER_FIRST_ADOPTION_PLAN.md`;
- `docs/31_PERSONALIZED_PAPER_FIRST_MASTER_PLAN.md`;
- `docs/implementation-reports/PHASE_1A_EXECUTION_CONTRACT.md`.

All 23 modules remain in the long-term architecture. However, the immediate release order is:

1. clean and honest sales presentation;
2. deep role personalization;
3. observed paper-first office pilot;
4. real-client readiness;
5. later module expansion.

## Implemented and deployed now

### Platform and security foundation

- Next.js public website and protected office/client shells.
- Supabase SSR authentication, PostgreSQL, RLS and private Storage.
- Firm tenancy, membership roles and presentation-only workspace profiles.
- Exact-email office invitations with server-controlled roles/workspaces, resend/revoke controls and privileged-invite AAL2 enforcement.
- Password and secure-email-link office sign-in.
- Self-service TOTP authenticator enrollment and current AAL visibility.
- Individual password rotation with a strong password policy.
- AAL2-gated membership suspension/restoration with preserved history.
- Server-side sign-in suspension coordination with fail-safe application authorization revocation.
- Sign out every other device and explicit emergency global sign-out controls.
- Permanent-user RLS guards and explicit Data API grants constrained by RLS.
- GitHub CI for lint, strict TypeScript, unit tests, production build, local Supabase migrations/pgTAP/RLS and Playwright public/authenticated-role tests.
- Vercel production deployment tied to `main`.

### Role-specific office homes and pilot guides

- Executive Command Center for the managing lawyer.
- Dan's Desk for the associate role.
- Secretary Quick Desk for the legal-secretary role.
- Persona-separated navigation and RLS-filtered metrics.
- Workspace profile affects presentation only and is not used for authorization.
- Role-specific one-page guides for Atty. Batalla, Dan, the secretary, standard office users and clients.
- Printable observed-pilot checklists with authority boundaries, normal routines, stop rules, success evidence, timing and follow-up fields.
- Build SHA and generation timestamp on printed pilot guides.

### Secretary call and callback workflow

- Guided incoming-call form with caller, contact, subject, message, urgency and received time.
- Callback-needed queue with named owner text and due time.
- Completed and no-action terminal outcomes.
- Firm-scoped call register and append-only call-event ledger.
- Controlled authenticated RPCs, office-role checks, RLS and metadata-minimized audit events.
- Quick Desk Calls navigation and Calls to Return metric.

Current limitation: callback ownership is still free text rather than a controlled staff selector, and review-before-save, safe drafts, duplicate-person lookup and Needs Review remain to be implemented.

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
- A production-safe server-only fallback exists when the dedicated public-form secret is absent or weak.
- Inquiry queues, intake detail, party capture, aliases, referral attribution, conflict candidate display, Dan recommendation, final lawyer decision and consultation scheduling.
- Recommendation lifecycle enforced at the database: `draft`, `ready_for_review`, `returned`, `accepted`, `superseded`.
- Append-only conflict decisions with lawyer-only insertion and terminal-decision enforcement.
- Intake state machine enforced at the database.
- Consultation scheduling blocked until an authoritative append-only `clear` decision exists.
- Lawyer double-booking protection.
- Printable intake/conflict packet identity with Chromium-verified page numbering.

Current operational follow-up: replace the fallback with a dedicated random `PUBLIC_FORM_RATE_LIMIT_SECRET` in Vercel Production and repeat synthetic acceptance.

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
- Matter chronology and internal-note capture.
- Private signed uploads to Supabase Storage.
- Matter-scoped storage paths.
- PDF, DOCX, JPG, PNG and TXT allowlisting with a 25 MB limit.
- Extension/MIME matching, file-signature inspection, server-side size verification and SHA-256 calculation.
- Atomic document/version finalization and named audit events.
- Short-lived audited signed downloads.
- Downloads blocked until checksum verification and malware status are both cleared.
- Secretary Scan and File station with paper-folder confirmation, visual/text preview, classification, exact SHA-256 duplicate warning and retry-safe capture identity.
- Captured versions remain quarantined and enqueue a private scan job.

Current limitation: the matter page still reflects an older generic three-column experience and some older mutations use raw browser alerts/basic direct-insert patterns. The approved target is a printable Matter Cover Sheet and consistent controlled mutation/error behavior.

### Private malware scanner implementation

- Real private ClamD `INSTREAM` worker code.
- Service-role-only job claims with worker identity, lease token and stale-worker rejection.
- Exact private-object download and SHA-256 verification before scanning.
- Verified `clean`, `infected` and `error` completion paths with engine and definition evidence.
- Database-computed report hashes, append-only scan events and named audit events.
- Hardened private Docker Compose stack with ClamD isolated from the public network.
- GHCR image publication using immutable commit tags and GitHub provenance attestation.
- Production runbook requiring immutable image digest, root-owned host secrets and synthetic clean/EICAR acceptance proof.
- **Operational limitation:** no persistent private scanner host has been provisioned or validated. Until that happens, uploaded versions remain quarantined and unavailable.

### Non-live integrations contained

- Microsoft Calendar and DocuSign placeholder effects are disabled.
- The UI does not manufacture connection records, events, envelopes or completion claims.
- Historical mock/demo records are labeled as non-live.

## Production and CI verification

Externally verified in GitHub CI:

- ESLint;
- strict TypeScript;
- unit/component tests;
- Next.js production build;
- Supabase migrations;
- PostgreSQL pgTAP/RLS suites covering office invitations, client isolation, recommendation transitions, conflict decisions, consultation clearance, intake states, physical-folder custody, retry-safe capture, scanner leases/results, account lifecycle and call logging;
- Playwright public and authenticated desktop/mobile role journeys;
- private scanner compilation/container build and immutable-image publication workflow.

Runtime-verified in production with synthetic identities and RLS active includes:

- managing-partner, Dan, secretary and client authentication;
- role-specific homes;
- one-matter client isolation;
- Dan recommendation creation/submission;
- lawyer recommendation acceptance and separate clear decision;
- consultation insertion through the clearance gate;
- physical-folder registration, checkout and return;
- named physical-folder audit events;
- production public inquiry HTTP 201 and idempotent HTTP 200 replay under the server-only rate-limit fallback;
- current Vercel production alias resolving to the latest `main` deployment.

No human-observed usability session or operational scanner-host acceptance is claimed.

## Approved target correction

The target experience is fully consolidated in `31_PERSONALIZED_PAPER_FIRST_MASTER_PLAN.md`.

### Public website

- Present an established law office, not a software project.
- Publish the already-approved official name, address, contact information and exact four services.
- Lead with Call the Office and Request Consultation.
- Add real approved team photography and a Meet the Team structure.
- Display the approved Banatao Systems Red Apple as a subordinate ownership mark,
  not as the office logo.
- Replace generic legal-template logo treatment through the approved identity workflow.
- Keep unverified titles, biographies, credentials, testimonials and case-result claims unpublished.

### Atty. Batalla

- Actual prioritized decision queue rather than count-first analytics.
- Direct Print Center for complete thick packets.
- Visible Dan authorship separate from final lawyer decision.
- Paper-decision reconciliation preserving decision-maker and recorder.

### Dan

- My Recommendations with revision/review status.
- Permission-scoped Relationships & Referrals.
- Controlled Knowledge/institutional memory.
- Print My Packet.

### Secretary

- Six single-purpose actions.
- Review-before-save.
- Safe drafts/recovery.
- Controlled staff selector with familiar names/approved portraits.
- Duplicate protection.
- Ordinary-language errors.
- Visible `I'm not sure — send this for checking` path.
- Complete Print station.

### Matter and paper loop

- Printable Matter Cover Sheet.
- Complete packet generation.
- Daily paper/digital reconciliation.
- Physical-folder exception routines.
- Convergence of older mutations on controlled, attributed, concurrency-safe behavior.

## Immediate priority and release order

### Release A — Clean and honest sales presentation

1. Merge the consolidated documentation and maintain the capability register.
2. Replace the production rate-limit secret.
3. Publish approved identity/contact/service content.
4. Rewrite public pages and add the approved team-photography content model.
5. Separate pilot mode from roadmap mode and hide unfinished actions.
6. Prepare coherent synthetic demonstration data.

### Release B — Deep role personalization

1. Atty. Batalla decision queue and Print Center.
2. Paper-decision reconciliation.
3. Secretary review, drafts, duplicate protection, controlled assignment, Needs Review and Print.
4. Dan My Recommendations, Relationships & Referrals, Knowledge and Print My Packet.

### Release C — Real paper-first pilot

1. Matter Cover Sheet.
2. Complete packet generation and daily reconciliation.
3. Folder exceptions.
4. Operational private scanner and acceptance evidence.
5. Individual credentials/MFA enforcement.
6. Observed Atty. Batalla, Dan and secretary sessions followed by usability corrections.

### Release D — Real-client readiness

1. Backup restoration drill.
2. Production authorization/negative-route tests.
3. Monitoring and incident procedures.
4. Retention/offboarding/continuity procedures.
5. Security review and penetration test.
6. Approved launch content and authorized sign-off.

## Present but incomplete

- **Public website:** secure forms and public shell exist; approved identity/contact/services are not yet fully published, public copy still contains project/development language, real team photography is not implemented and the generic scale mark is not final office branding. The approved Banatao Systems Red Apple is a separate ownership mark and does not resolve `OPEN-024`.
- **Contacts:** list/intake-party capture exist; full CRUD, mature duplicate review/merge, relationship management and mature conflict search remain incomplete.
- **Matters:** list, access, chronology and notes exist; Matter Cover Sheet, complete lifecycle, team administration and consistent audited mutations remain incomplete.
- **Tasks/deadlines:** basic lists and assignments exist; mature mutation, dependencies, reminders, source/calculation history, escalation and print output remain incomplete.
- **Documents:** private upload, validation, quarantine, worker code and download gates exist; operational scanner host, OCR, sharing, acknowledgments, templates and mature evidence workflows remain incomplete.
- **CMS:** list foundation exists; approval/edit/publishing workflow remains incomplete.
- **Security:** invitations, MFA enrollment, password rotation, suspension/restoration and session sign-out exist; real-user enrollment/enforcement, recovery drills, monitoring and complete audit-viewer coverage remain incomplete.
- **Client portal:** matter cards and messaging exist; scanner-cleared document sharing, requests, appointments, notifications, attachments and full administration remain incomplete.
- **Executive Command Center:** attention metrics and role guide exist; actual decision queue, Print Center, hearings and monthly reporting remain incomplete.
- **Dan's Desk:** assigned matters/tasks and conflict counts exist; My Recommendations, relationship/referral follow-up, Knowledge, hearings and print packet remain incomplete.
- **Secretary Quick Desk:** inquiries, appointments, folder workflows, Scan and File, call/callback queue and guide exist; review-before-save, safe drafts, duplicate prevention, controlled assignment, Needs Review and Print station remain incomplete.
- **Paper-first adoption:** folder custody, QR covers, Scan and File and guides exist; complete packet service, daily reconciliation, folder exceptions and observed staff pilot remain incomplete.

## Deliberately deferred until after the personalized pilot

- billing and payments;
- full accounting;
- general-purpose AI or automated legal advice;
- broad calendar and e-signature integrations;
- reputation management and marketing analytics;
- advanced client self-service;
- decorative dashboards and visual-theme expansion.

## Meaning of this repository

The repository contains the BatallaOS construction manual, tested technical foundation, deployed workflow slices and production pilot evidence.

A personalized title, page, button, table, schema or isolated security feature is not a completed BatallaOS module. Completion requires end-to-end workflow, validation, authorization, audit behavior, ordinary-language error states, printable output where applicable, observed role usability, tests, documentation, deployment evidence and safe rollback.
