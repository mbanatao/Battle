# Product Requirements

Requirement IDs are stable and must be referenced in PRs, tests and the traceability matrix.

## Public website and CMS

- **PUB-001** The public site shall provide Home, Services, About the Office, Meet the Team, Contact, Inquiry, Consultation Request, Privacy and Disclaimer pages; legacy `/practice-areas` may redirect to Services.
- **PUB-002** Unverified professional claims shall never render as published content.
- **PUB-003** Every public form shall state that submission does not create an attorney-client relationship.
- **PUB-004** Public forms shall capture explicit privacy consent version and timestamp.
- **PUB-005** Public submissions shall be rate limited, bot-protected, validated server-side and monitored for abuse.
- **PUB-006** Published content shall have an authorized approver, source reference and review date.
- **PUB-007** The CMS shall support preview, approval, publish, archive and rollback.
- **PUB-008** Public pages shall meet accessibility and responsive-design requirements.
- **PUB-009** The public homepage shall present the office rather than the software architecture and shall prioritize verified identity, authentic approved imagery, approved services and ordinary-language contact actions.
- **PUB-010** The public site shall publish only the canonical office identity/contact record and exact approved service headings from `30_VERIFIED_PUBLIC_CONTACT_DETAILS.md`.
- **PUB-011** Primary public actions shall be **Call the Office** and **Request Consultation**; Client Portal and Office Login shall be secondary secure-access actions.
- **PUB-012** Public team profiles shall require approved full name, public title, factual biography, portrait asset, focal point, alt text, publication permission and approval state.
- **PUB-013** The site shall not publish unverified credentials, specialties, awards, testimonials, case results or years-of-experience claims.
- **PUB-014** Telephone, email and directions actions shall be tested on a real phone before public launch.
- **PUB-015** Generic legal-template iconography shall not be represented as the final office logo; approved identity variants and provenance shall be recorded.

## Identity and access

- **IAM-001** Every protected request shall verify a Supabase session server-side.
- **IAM-002** Every firm-owned query or mutation shall resolve an active firm membership.
- **IAM-003** Matter-sensitive access shall require matter authorization in addition to firm membership.
- **IAM-004** Sensitive administration shall require AAL2 MFA.
- **IAM-005** User invitation, activation, role change, suspension and offboarding shall be auditable.
- **IAM-006** External collaborator access shall have an expiry date and explicit matter scope.
- **IAM-007** Emergency access shall require reason, AAL2, approval or documented exception, and prominent audit alerts.
- **IAM-008** Client portal identity and permissions shall be separate from staff membership.
- **IAM-009** Every permanent office user shall use an individual credential before real client information is introduced.
- **IAM-010** Privileged and other approved sensitive workflows shall enforce the approved MFA/AAL2 policy rather than merely displaying enrollment controls.
- **IAM-011** Staff portraits, familiar names, workspace labels and professional relationship metadata shall never substitute for authenticated identity, role or matter authorization.

## Intake and conflict checks

- **INT-001** Staff shall convert a public inquiry into structured prospective-client intake without losing the original submission.
- **INT-002** Intake shall capture prospective client, adverse parties, related entities, matter summary, jurisdiction, urgency and source.
- **INT-003** The system shall search contacts, aliases, organizations, relationships and historical matter parties for conflict candidates.
- **INT-004** Fuzzy or phonetic matches shall be candidates, never automatic conflict conclusions.
- **INT-005** An authorized lawyer shall record conflict disposition, reasoning, reviewer and timestamp.
- **INT-006** A matter may not become `open` until conflict clearance and engagement approval are recorded.
- **INT-007** Declined prospects shall be retained under an approved retention policy with access restrictions.
- **INT-008** Intake conversion shall be transactional and idempotent.
- **INT-009** An assigned Dan recommendation shall preserve author, revision state, source basis and review status separately from the final lawyer decision.
- **INT-010** Atty. Batalla's home shall receive the actual pending decision item and printable review packet, not only a count.

## Contacts and organizations

- **CRM-001** Contacts shall support persons and organizations.
- **CRM-002** Persons shall support aliases, former names, contact methods, addresses and relationships.
- **CRM-003** Organizations shall support trade names, registration identifiers, officers, directors, representatives, parents and subsidiaries.
- **CRM-004** Duplicate detection shall surface probable matches before creation.
- **CRM-005** Merge shall preserve provenance and redirect references without destructive deletion.
- **CRM-006** Contact notes shall support confidentiality classification and matter scope.
- **CRM-007** Professional introductions and referrals shall preserve the referring or introducing contact, source, provenance, relationship owner and permission scope without using relationship influence as authorization.
- **CRM-008** Secretary contact creation shall permit use of an existing match, deliberate separate creation or Needs Review; it shall never silently merge records.

## Matters

- **MAT-001** Every matter shall have a unique firm-controlled matter number.
- **MAT-002** Every active matter shall have a responsible lawyer.
- **MAT-003** Matter statuses shall follow approved transitions and retain history.
- **MAT-004** Matter access shall support viewer, contributor and manager membership plus restricted allowlists.
- **MAT-005** Matter parties shall identify role, adversity and representation relationships.
- **MAT-006** Matter workspace shall show Cover Sheet, parties, team/access, chronology, deadlines, tasks, documents, evidence, notes, communications, paper folder, history, print packet, time and billing as permitted.
- **MAT-007** Status, responsible lawyer, confidentiality or closure changes shall record reason and audit event.
- **MAT-008** Closing a matter shall require closing checklist completion and retention classification.
- **MAT-009** Concurrent edits shall use optimistic version checks and reject stale updates.
- **MAT-010** The matter route shall open with a printable Matter Cover Sheet showing matter number/title, client, responsible lawyer, current stage, next action/owner, next deadline, confidentiality and physical-folder location/current holder.
- **MAT-011** Important chronology, note and matter mutations shall preserve attributed history, request correlation and safe correction rather than relying on destructive direct replacement.

## Tasks, events and deadlines

- **CAL-001** Tasks shall support assignee, reviewer, priority, status, due date, dependencies and completion evidence.
- **CAL-002** Deadlines shall record source, calculation method, confidence/confirmation and responsible owner.
- **CAL-003** Deadline changes shall preserve old value, new value, actor, reason and timestamp.
- **CAL-004** Hearings and appointments shall support location, remote link, attendees and reminders.
- **CAL-005** Reminders shall escalate based on urgency and remain visible until acknowledged.
- **CAL-006** External calendar synchronization shall never be the sole authoritative deadline record.
- **CAL-007** Completed or cancelled items shall remain auditable.
- **CAL-008** Tasks/deadlines shall support printable office and matter packets before calendar integration is required.

## Documents and evidence

- **DOC-001** All matter files shall live in private storage with matter-scoped paths.
- **DOC-002** Every document version shall be immutable and have file metadata and SHA-256 integrity hash.
- **DOC-003** Upload shall validate size, MIME type, extension, malware-scan state and uploader authorization.
- **DOC-004** Downloads shall use short-lived signed URLs generated only after authorization.
- **DOC-005** Document status shall support draft, review, final, executed and archived.
- **DOC-006** Sharing with clients or external users shall be explicit, revocable and time-bounded.
- **DOC-007** Evidence items shall support source, custodian, acquisition date, integrity hash and chain-of-custody events.
- **DOC-008** Deletion of executed, final, evidence or legal-hold material shall be blocked; supersede or archive instead.
- **DOC-009** Generated documents shall record template version, inputs and approver.
- **DOC-010** A captured document shall remain unavailable until the exact object checksum is verified and the private scanner records a verified clean result.
- **DOC-011** Production document download shall not be represented as operational until the persistent private scanner host passes harmless-file, EICAR, checksum-mismatch, outage and retry acceptance.

## Client portal and communications

- **POR-001** Clients shall see only explicitly shared matters, documents, messages, appointments, requests and invoices.
- **POR-002** Internal notes, conflict data, privileged strategy and staff-only documents shall never be portal-visible.
- **POR-003** Secure messages shall be matter-scoped and auditable.
- **POR-004** Client uploads shall enter a quarantine/review state before becoming matter documents.
- **POR-005** Portal invitations shall expire and require identity verification.
- **POR-006** Revoking portal access shall invalidate sessions and future signed links.
- **POR-007** Read/acknowledgment status shall be recorded for critical messages and shared documents.
- **POR-008** Portal document shares shall reference only scanner-cleared versions and remain explicit, revocable and matter-scoped.

## Billing and finance

- **BIL-001** Time entries shall store matter, worker, date, duration, narrative, rate source and billable state.
- **BIL-002** Expenses shall store amount, currency, date, category, receipt, payee and approval state.
- **BIL-003** Billing arrangements shall support hourly, fixed fee, retainer and non-billable/pro bono configurations.
- **BIL-004** Invoice calculations shall use database decimal values and reproducible line items.
- **BIL-005** Issued invoices shall be immutable; corrections use voids, credit notes or replacement invoices.
- **BIL-006** Payments shall be marked settled only by verified provider event or authorized manual reconciliation.
- **BIL-007** Retainer ledger shall preserve every debit, credit, adjustment and balance.
- **BIL-008** Financial access shall be constrained by role and matter authorization.
- **BIL-009** Reports shall distinguish billed, collected, outstanding, unbilled and written-off amounts.

## Audit, security and operations

- **SEC-001** RLS shall be enabled and tested for every tenant, matter, portal and financial table.
- **SEC-002** Service-role credentials shall never be exposed to the browser.
- **SEC-003** Sensitive events shall create append-only audit records with actor, subject, context and request correlation ID.
- **SEC-004** Exports shall require permission, reason, scope, expiration and audit trail.
- **SEC-005** Production shall implement rate limits, security headers, dedicated secrets management, dependency scanning and alerting.
- **SEC-006** Backups shall be encrypted and restoration-tested.
- **SEC-007** User offboarding shall revoke sessions, disable membership and transfer work.
- **SEC-008** Retention and legal hold shall prevent unauthorized destruction.
- **SEC-009** Logs shall minimize personal data and never contain document contents or secrets.
- **SEC-010** Incident response shall support detection, containment, investigation, notification assessment and recovery.
- **SEC-011** The dedicated production public-form HMAC secret shall be independent, random and stored only in the production secret manager; fallback derivation is an availability safety net, not final configuration.
- **SEC-012** Production monitoring shall alert on public-form failure, scanner unavailability/backlog, repeated authentication failure, suspicious authorization denial, deployment failure and backup failure without logging confidential legal content.
- **SEC-013** Release readiness shall include a backup restoration drill, production negative-authorization tests, scanner recovery, incident procedure and safe paper-continuity plan.

## AI

- **AI-001** Production AI shall be disabled until the AI release gate is approved.
- **AI-002** AI context shall be matter-scoped and authorization-checked server-side.
- **AI-003** AI outputs shall be labeled draft and require lawyer review.
- **AI-004** AI shall never autonomously send, sign, file, settle, advise a public user or commit legal positions.
- **AI-005** Prompt, model, source references, output, reviewer and disposition shall be auditable under an approved retention policy.
- **AI-006** Uploaded or retrieved content shall be treated as untrusted and isolated from system instructions.

## Paper-first office adoption

- **PAP-001** BatallaOS shall adapt to the office's existing paper-first routine; critical users shall not be required to understand software terminology or technical identifiers.
- **PAP-002** Atty. Batalla, Dan Tejada and the secretary shall receive three distinct role-specific home screens and primary actions rather than one dense generic dashboard; Dan's associate workspace shall not be treated as a secretary or clerical workflow.
- **PAP-003** Staff-facing critical screens shall use plain language, large readable text, high contrast, obvious buttons and one clearly dominant next action.
- **PAP-004** Every critical screen and printout shall identify the client or prospective client, matter or intake reference, responsible person, current status and next required action.
- **PAP-005** Every critical legal-office workflow shall provide an authorized printable packet complete enough to review without reopening the application.
- **PAP-006** Printed packets shall preserve page numbers, record identity, version date, confidentiality label, preparer, reviewer and print timestamp.
- **PAP-007** Physical folders shall be linked to digital matters through configurable matter/folder identifiers, labels or QR codes, and auditable location/movement history.
- **PAP-008** Scanning and staff-assisted encoding shall minimize typing through previews, templates, controlled choices and defaults while requiring review before final save.
- **PAP-009** The public contact experience shall prioritize Call the Office, Request Consultation, Get Directions, Send an Inquiry and Email the Office, and shall request only a short privacy-safe initial summary.
- **PAP-010** Public content updates shall require preview, authorized approval, mobile verification, button testing and a content-log entry.
- **PAP-011** Critical staff workflows shall have printed one-page guides and observed usability tests using synthetic data with the intended role representative.
- **PAP-012** Initial internal rollout shall support a controlled parallel paper/digital period and a reconciliation report before paper practices are changed or retired.
- **PAP-013** Trusted senior staff shall receive respectful personalized workspaces and visible authorship of their recommendations, while titles, visual prominence and personalization remain separate from role-based authorization and final legal approval.
- **PAP-014** Dan's internal experience shall recognize his confirmed position as a highly trusted associate with a substantial professional and referral network, support permission-scoped relationship and referral work, and keep that role separate from the secretary's assisted clerical workflow.
- **PAP-015** Atty. Batalla's home shall provide actual prioritized decisions and a direct Print Center; an analytics/count wall alone does not satisfy his role experience.
- **PAP-016** The system shall support controlled recording of Atty. Batalla's marked paper decision while separately preserving decision-maker, recorder, source packet and required authorization.
- **PAP-017** Important secretary records shall follow **Write it down** → **Please check** → **Save and add to the office queue**.
- **PAP-018** Secretary workflows shall auto-save safe drafts, recover after ordinary interruption, preserve entered data on retry and provide an attributed correction path.
- **PAP-019** Secretary workflows shall provide a visible **I'm not sure — send this for checking** action that creates a Needs Review item with a named owner/queue.
- **PAP-020** Assignment selectors shall use active staff records with familiar names, roles and optional approved portraits where this reduces recognition errors; portrait presentation never changes authorization.
- **PAP-021** Firm-facing pilot mode shall show only working end-to-end workflows and shall not expose disabled roadmap actions, `Next slice` labels, empty modules or fake integrations.
- **PAP-022** The office shall receive a printable daily reconciliation report covering folder custody/exceptions, quarantine, unscanned paper, callbacks, consultations, pending decisions, Dan reviews and overdue work.
- **PAP-023** Real approved team photography and authentic office branding are required personalization elements; public image/name/title association requires approval and permission.

## Quality and usability

- **NFR-001** Protected pages shall not expose confidential data in page source, logs, analytics or client caches beyond authorization.
- **NFR-002** Core workflows shall be keyboard accessible and responsive.
- **NFR-003** Empty, loading, error and permission-denied states shall be explicit.
- **NFR-004** Mutations shall be idempotent where retries are possible.
- **NFR-005** Search results shall respect the same RLS and matter authorization as direct access.
- **NFR-006** Production deployments shall pass lint, strict typecheck, unit, integration, RLS, E2E and build gates.
- **NFR-007** Critical queries shall have indexes and performance budgets defined before launch.
- **NFR-008** The system shall provide accessible audit-friendly exports without permitting unrestricted database dumps.
- **NFR-009** Critical office workflows shall not use raw browser alerts, raw provider/database messages or silent destructive form resets.
- **NFR-010** Observed role usability shall record completion time, errors, assistance and unresolved confusion; required assistance or software terminology causes acceptance failure.
- **NFR-011** Repository automation shall add dependency update automation, static analysis, secret scanning/push protection, coverage thresholds, migration linting and post-deployment smoke testing before real-client readiness.
