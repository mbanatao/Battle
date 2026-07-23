# Dependency-Ordered Implementation Roadmap

Agents must implement in this order unless a recorded decision changes dependencies. Each epic is delivered through focused PRs; no “build the whole app” mega-PR.

## Current execution correction — personalized paper-first pilot first

The technical foundation now exceeds the consistency and observed-usability maturity of the visible product. The next work must follow `31_PERSONALIZED_PAPER_FIRST_MASTER_PLAN.md` rather than expanding horizontally into billing, broad integrations or general-purpose AI.

### Release A — Clean and honest sales presentation

1. Maintain one truthful capability register and reconcile stale status documents.
2. Replace the production public-form rate-limit fallback with a dedicated secret.
3. Publish the approved office name, address, telephone numbers, email and exact four service headings.
4. Rewrite public pages as a real law-office experience rather than a software-project explanation.
5. Add the real-team photography content model and approved Meet the Team presentation.
6. Replace generic legal-template logo treatment with the approved identity workflow.
7. Separate firm-facing pilot mode from administrator/developer roadmap mode; no dead `Next slice` actions in the pilot.
8. Prepare one coherent synthetic inquiry-to-consultation demonstration story.

### Release B — Deep role personalization

1. Atty. Batalla actual decision queue.
2. Atty. Batalla Print Center and paper-decision reconciliation.
3. Secretary review-before-save, safe drafts/recovery, duplicate protection, controlled staff selectors and Needs Review lane.
4. Secretary Print station.
5. Dan's My Recommendations, Relationships & Referrals, Knowledge and Print My Packet.

### Release C — Real paper-first office pilot

1. Matter Cover Sheet redesign.
2. Complete packet generation and daily paper/digital reconciliation.
3. Physical-folder exception workflows.
4. Persistent private scanner deployment and clean/EICAR acceptance.
5. Individual credential rotation and MFA enforcement.
6. Observed Atty. Batalla, Dan and secretary sessions; fix every hesitation, error and assistance dependency.

### Release D — Real-client readiness

1. Backup restoration drill.
2. Production authorization and negative-route testing.
3. Monitoring, scanner health, backup health and incident procedures.
4. Retention, offboarding and continuity procedures.
5. Security review and penetration test.
6. Approved public/legal content and authorized launch sign-off.

No later release epic may displace these gates unless a new Approved decision records the reason.

## Release 0 — Repository and quality foundation

### EPIC-000 Documentation and truth baseline — complete, ongoing reconciliation required

- Master blueprint, requirements, workflows, permissions, data model, screens, tests, roadmap and definition of done.
- `31_PERSONALIZED_PAPER_FIRST_MASTER_PLAN.md` is the approved consolidated target experience and execution correction.
- Status documents must be updated whenever shipped capability changes; stale summaries are defects.

### EPIC-001 Test infrastructure — complete and externally verified

- Vitest/RTL, Playwright and Supabase local pgtap harness are installed.
- CI runs unit, build, RLS and browser tests.
- Docker-backed RLS and authenticated role journeys run in GitHub CI.
- The isolation suite is mutation-sensitive: weakening tested read policies exposes extra synthetic rows and fails expected-count assertions.
- Remaining security automation work includes dependency updates, static analysis, secret scanning/push protection, coverage thresholds, migration linting and post-deployment smoke tests.

### EPIC-002 Auth, MFA and membership hardening — substantial slices implemented, release gate remains

Implemented slices include exact-email invitations, AAL2 gates for privileged invitation/offboarding actions, self-service authenticator enrollment, password rotation, membership suspension/restoration and session sign-out controls.

Remaining release gates:

- replace shared pilot credentials with individual credentials;
- complete each real user's own MFA enrollment;
- enforce AAL2 for all approved sensitive actions;
- verify lost-device, recovery, offboarding and immediate-revocation procedures in the deployed pilot.

### EPIC-003 Audit and request correlation — partial

- Existing modules contain named append-only audit events and request correlation in important workflows.
- Complete a consistent cross-module audit service, redacted diff standard, correlation propagation and usable audit viewer.
- Older matter mutations must converge on the controlled, attributed, concurrency-safe pattern used by newer modules.

### EPIC-004 Paper-first office adoption foundation — active priority

This is an early cross-cutting dependency for every staff-facing legal workflow. It is not a later usability enhancement.

Implemented slices include role-specific homes, physical-folder custody and authenticated QR covers, Scan and File capture, role guides, call logging/callback queue and production evidence for selected synthetic flows.

Required completion work:

- firm-facing pilot mode without unfinished actions;
- actual Atty. Batalla decision queue and Print Center;
- paper-decision reconciliation;
- complete Dan's Desk workflows;
- secretary review-before-save, drafts, duplicate protection, controlled assignment and Needs Review;
- shared complete packet generation;
- Matter Cover Sheet and daily reconciliation;
- folder exception workflows;
- observed human usability evidence.

Personalization, professional influence, portraits, referral ownership and internal title display must remain separate from database roles, matter access and final legal approval.

Detailed execution slices and evidence are defined in `29_PAPER_FIRST_ADOPTION_PLAN.md` and `31_PERSONALIZED_PAPER_FIRST_MASTER_PLAN.md`.

EPIC-004 may proceed in parallel with remaining EPIC-002 and EPIC-003 work, but no affected office workflow is complete until its applicable paper-first and observed-usability gates pass.

## Release 1 — Intake and legal core

### EPIC-010 Contact/organization CRM

- Full CRUD, aliases, contact methods, addresses, professional/referral/introducer relationships and provenance.
- Duplicate detection, candidate review, controlled merge and merge history.
- Secretary-facing contact search must minimize typing and never silently merge identities.

### EPIC-011 Structured intake

- Inquiry conversion, intake detail, parties, urgency, missing information, referral attribution and ownership through the secretary-assisted workflow.
- Secretary review-before-save, draft recovery and Needs Review are required, not separate later enhancements.

### EPIC-012 Conflict checking

- Search terms, candidates, review and append-only lawyer decisions.
- Assigned senior-associate recommendations remain separately attributed from final lawyer decisions.
- Atty. Batalla receives the actual decision item and printable packet from his home.

### EPIC-013 Engagement and matter opening

- Engagement record, opening checklist, atomic conversion and matter numbering.
- Physical-folder creation/label and digital matter identity remain synchronized.

### EPIC-014 Matter workspace

- Printable Matter Cover Sheet first.
- Parties, team/access, chronology, notes, communications, documents, evidence, folder state and status history.
- Matter number, confidentiality, responsible lawyer, next action, next deadline and physical-folder holder remain visible.

### EPIC-015 Tasks and optimistic concurrency

- Task CRUD, assignments, reviewer, dependencies, revision and completion evidence.
- Reminders, blocked reasons, reopening reason and printable task/deadline lists.
- Concurrency conflicts must be explained without losing the user's work.

## Release 2 — Deadlines and documents

### EPIC-020 Events, deadlines and reminders

- Confirmed deadline model, source/calculation explanation, revisions, in-app notifications and escalation.
- Change history and printable deadline packet.

### EPIC-021 Calendar integration foundation

- Provider abstraction and one approved calendar provider after review.
- Must not block the manual/printed appointment workflow.

### EPIC-022 Private document vault

- Upload session, quarantine, validation, versioning, signed download and metadata UI.
- The private ClamAV worker code/image exists; the persistent host and production clean/EICAR acceptance remain operational gates.

### EPIC-023 Document review, templates and generation

- Status approval, template versions, generation jobs and PDF output.
- Shared packet service must support thick complete packets, continuous page numbering and print audit evidence.

### EPIC-024 Evidence and chain of custody

- Evidence items, original integrity, custody events and export log.

### EPIC-025 E-signature integration

- Only after provider decision and security review.
- Not a dependency of the personalized paper-first pilot.

## Release 3 — Client collaboration

### EPIC-030 Portal identity and invitations

- Portal user model, terms, invitation, expiry, revocation and RLS tests.

### EPIC-031 Explicit portal sharing

- Matter summaries, scanner-cleared document version shares and acknowledgments.

### EPIC-032 Secure messaging and client requests

- Portal-visible threads, immutable messages, quarantined uploads and requests.
- Preserve the urgent/direct-office-contact rule.

### EPIC-033 Portal appointments

- Shared consultations/events and confirmation/cancellation history.

## Release 4 — Billing and operations

These epics remain part of the complete product but must not displace Releases A–D above.

### EPIC-040 Billing arrangements and rates

- Versioned arrangements/rates and permissions.

### EPIC-041 Time and expenses

- Entry, approval, revisions and receipts.

### EPIC-042 Retainer ledger

- Append-only ledger and reconciliation rules.

### EPIC-043 Invoicing

- Draft/review/issue/void/credit note and immutable issued snapshots.

### EPIC-044 Payments and receipts

- Manual reconciliation first; provider integration separately approved.

### EPIC-045 Reports

- Workload, deadlines, intake, billing and security reports with definitions and permissions.
- Atty. Batalla's plain-language monthly office report is also an EPIC-004 print-first requirement and may be delivered earlier without implementing billing.

## Release 5 — Governance and controlled intelligence

### EPIC-050 Retention, legal hold and disposition

- Policy tables, review queue and legal hold enforcement.

### EPIC-051 Export controls and data-subject workflows

- Approved export jobs and privacy request tracking.

### EPIC-052 Operational security

- Incident management, session/device visibility, backup state, scanner health and integration health.

### EPIC-053 AI infrastructure and policy gate

- Provider abstraction, matter retrieval, source references, audit, kill switch and human review.

### EPIC-054 Approved AI use cases

- One use case at a time, beginning with low-risk internal summarization on synthetic/staging data.
- AI never becomes a prerequisite for the first office pilot or a public legal-advice feature.

## Release 6 — Production readiness

### EPIC-060 Public content verification and launch

- Approved logo, authentic team portraits, attorney/staff profiles, office/contact details, exact approved services and legal notices.
- The public narrative must present the office, not the software architecture.

### EPIC-061 Data migration/import tooling

- Only after source data inventory and mapping approval.

### EPIC-062 Backup restore, penetration test and incident drill

- Must pass before live client-document cutover.

### EPIC-063 Production cutover

- Supabase/Vercel/scanner-host configuration, admin onboarding, monitoring, training and rollback plan.
- Requires observed role usability and a safe paper-continuity procedure.

## Epic execution template

Every epic must document:

- objective and requirement IDs;
- dependencies;
- schema/migration changes;
- routes/components/actions;
- permissions and RLS;
- audit events;
- tests and fixtures;
- data migration/backfill;
- security/privacy impact;
- paper-first role fit and role-specific next actions;
- printable outputs and paper/digital reconciliation where applicable;
- personalization/recognition behavior and proof that it does not expand authorization;
- portrait/public-content approval impact where applicable;
- pilot-mode visibility and proof that unfinished actions are not exposed;
- observed usability evidence and one-page guides for affected old-school roles;
- rollout/rollback;
- screenshots with synthetic data;
- unresolved risks.
