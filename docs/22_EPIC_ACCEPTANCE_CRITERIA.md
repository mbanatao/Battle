# Epic Acceptance Criteria

Each epic must satisfy the global Definition of Done plus the specific conditions below.

## Cross-cutting personalized-pilot gates

Every affected epic must also prove:

- firm-facing pilot mode shows only working end-to-end actions;
- no disabled `Next slice` card, fake integration, empty module or developer-state label appears in the ordinary office pilot;
- Atty. Batalla, Dan and secretary role presentation never changes authorization;
- critical output is printable where required;
- observed usability evidence records completion time, errors, assistance and confusion;
- public team photography/name/title content has the required approval and permission.

## Foundation

### EPIC-001 Test infrastructure

- Vitest/RTL, Playwright and local Supabase test workflow are installed and documented.
- CI runs unit, RLS and browser tests on every PR.
- At least one component, validation, server-action integration and RLS isolation test pass.
- Deliberately weakening a tested policy fails CI.
- Before real-client readiness, dependency update automation, static analysis, secret scanning/push protection, coverage thresholds, migration linting and post-deployment smoke tests are active.

### EPIC-002 Auth, MFA and memberships

- Admin can invite, activate, change role, disable and offboard a synthetic user.
- Sensitive changes require AAL2.
- Disabled user and revoked sessions lose access.
- Every change creates an audit event.
- Cross-firm and self-escalation tests fail safely.
- Every permanent real office user has an individual credential before real client information is introduced.
- Required roles complete user-owned MFA enrollment; the application enforces approved AAL2 gates rather than merely showing enrollment controls.
- Lost-device, recovery, suspension/restoration and emergency global sign-out procedures are tested.

### EPIC-003 Audit and request correlation

- Every protected mutation has a request ID.
- Audit viewer filters by actor, event, object, matter, date and outcome.
- Audit records cannot be updated/deleted through normal roles.
- Sensitive payloads are redacted.
- Older matter mutations are reconciled to the same attributed, request-correlated and correction-safe standard as newer controlled workflows.

### EPIC-004 Paper-first office adoption foundation

- Atty. Batalla, Dan and secretary role homes expose only their primary ordinary-language actions in pilot mode.
- Atty. Batalla's first screen lists actual prioritized decision items with client/intake identity, required decision, preparer/Dan attribution, urgency, physical-folder state, next owner and Print action; counts alone do not pass.
- Atty. Batalla has a direct Print Center for decision, intake/conflict, consultation, matter, hearing, chronology, task/deadline, document/evidence, folder and monthly packets.
- A controlled paper-decision workflow preserves Atty. Batalla as decision-maker and the permitted encoder as recorder, including source packet and audit evidence.
- Dan's Desk displays his approved internal name/title, assigned cases, reviews, My Recommendations, authorized Relationships & Referrals, Hearings, Knowledge and Print My Packet using a mature large-text treatment.
- Dan is never presented as secretary, clerk or administrative support; the older non-technology-oriented secretary receives a separate guided Quick Desk.
- Relationship/referral views preserve introducer/referrer provenance and follow-up while hiding unauthorized contacts, intakes and matters.
- Recommendations authored by Dan remain visibly attributed in screen and print output, with revision/status showing whether Atty. Batalla reviewed, returned, accepted or superseded them.
- Knowledge entries preserve author, source, approval, visibility, review date and change history.
- Personalization, portraits, title display, professional influence, referral ownership and network membership do not grant extra access or approval rights; negative authorization tests prove the separation.
- Secretary important records use **Write it down** → **Please check** → **Save and add to the office queue**.
- Secretary safe drafts survive ordinary interruption and retry without duplicate records.
- Secretary contact creation shows possible duplicates and supports Use Existing, Deliberate Separate Creation or Needs Review; no silent merge.
- Staff/callback assignment uses active staff records with familiar names/roles and optional approved portraits rather than uncontrolled free text for internal owners.
- Secretary has a visible **I'm not sure — send this for checking** action producing an attributed Needs Review item.
- Critical secretary flows use ordinary-language error summaries and do not use raw browser alerts/database messages or silent destructive resets.
- Shared packet generation records table of contents, continuous page numbers, record identity, version date, confidentiality, preparer, reviewer and print timestamp.
- Physical-folder checkout, return, relocation, missing/found and exception handling preserve append-only movement history and authorization.
- Scan sessions preview pages, confirm matter/classification, enter quarantine and remain retry-safe.
- Daily reconciliation covers folder custody/exceptions, quarantine, unscanned paper, callbacks, consultations, pending decisions, Dan reviews and overdue work.
- Printed one-page guides and observed synthetic-data usability sessions exist for all critical role journeys.

## Public experience and content

### Public website personalized launch slice

- Home leads with verified office identity, authentic approved imagery, exact approved services and Call/Consultation actions rather than software architecture.
- Contact publishes only the canonical approved office name, address, telephone numbers and email.
- Services publishes exactly the four approved headings until broader content is approved.
- Meet the Team uses real approved portraits with approved name, title, factual biography, alt text, focal point and publication permission.
- Unverified credentials, specialties, awards, testimonials, case results and years-of-experience claims do not render in body, metadata, structured data or asset names.
- Generic scale/icon treatment is not represented as the final approved logo.
- Client Portal and Office Login are visually secondary to prospective-client actions.
- Call, email and directions links pass real-phone acceptance.
- Mobile/desktop screenshots and accessibility checks pass.

## Intake and legal core

### EPIC-010 Contact/organization CRM

- Person and organization CRUD, aliases, contact methods, addresses and relationships work.
- Professional/referrer/introducer relationships and referral attributions record provenance, confidentiality, relationship owner and follow-up without granting access.
- Duplicate candidates display before create.
- Secretary can select an existing person, deliberately create a separate record after review or send the item to Needs Review.
- Approved merge preserves references/history.
- Firm isolation tests pass.

### EPIC-011 Structured intake

- Inquiry converts without losing original submission.
- Intake records client/adverse parties, urgency, jurisdiction, owner and missing information.
- Secretary-assisted intake records referral channel and any authorized referring/introducing contact without requiring Dan to perform clerical intake.
- Status transitions are enforced and audited.
- Conversion is idempotent.
- Secretary can complete the guided intake, review before save, recover a draft and print a privacy-safe checklist/packet without navigating unrelated modules.

### EPIC-012 Conflict checking

- Search includes names, aliases, organizations, relationships, prior intakes and matter parties.
- Candidate reasons are visible.
- Only authorized lawyer records append-only decision.
- Matter opening is blocked without approved disposition.
- Conflict packet is printable and complete enough for lawyer review off-screen.
- An assigned Dan recommendation is separately attributed and cannot satisfy the final lawyer-decision gate.
- Atty. Batalla's home receives the actual decision card and Print action.

### EPIC-013 Engagement and matter opening

- Versioned engagement record and opening checklist exist.
- Matter number is generated transactionally.
- Conversion creates matter, parties, team and initial events atomically.
- Retry cannot create duplicate matter.
- Opening produces the approved matter/folder identity, printable folder cover and initial physical-folder location record.

### EPIC-014 Matter workspace

- The route opens with a printable Matter Cover Sheet showing matter number/title, client, responsible lawyer, stage, next action/owner, deadline, confidentiality and physical-folder location/current holder.
- Cover Sheet, parties, team, chronology, deadlines, tasks, documents, evidence, notes, communications, Paper Folder, History and Print Packet are operational as permitted.
- Restricted titles/content do not leak.
- Status/responsible lawyer/confidentiality changes require reason and audit.
- Chronology/note corrections preserve attribution/history rather than destructive replacement.
- Complete matter packet and authorized folder location are available from the workspace.

### EPIC-015 Tasks and concurrency

- CRUD, assignment, reviewer, priority, dependency, blocked reason and completion evidence work.
- Stale update is rejected and surfaced without losing the user's entered work.
- Reopening requires reason/history.
- Overdue filters and matter isolation tests pass.
- Printable task/deadline lists exist.

## Deadlines and documents

### EPIC-020 Deadlines/reminders

- Deadline requires source, owner and confirmation state.
- Revision preserves prior value/reason and calculation/source explanation.
- Reminder instances are idempotent and escalated.
- External calendar is not authoritative.
- Daily agenda, deadline sheet and hearing-preparation packet print with owner, source and confirmation state.

### EPIC-021 Calendar integration

- Provider abstraction, encrypted token reference, sync mapping and conflict queue exist.
- Disconnect preserves internal events.
- Webhook/sync retry is idempotent.
- Manual/printed appointment and deadline workflows remain usable when the provider is unavailable.

### EPIC-022 Private document vault

- Authorized upload, quarantine, scan state, immutable version, hash and signed download work.
- Cross-firm/matter paths and guessed IDs fail.
- New version does not overwrite old bytes.
- Secretary scan confirms matter/document/classification, handles retries without duplication and links the digital version to physical-folder identity.
- Production download remains blocked until the exact object checksum and private verified-clean scan result are present.
- Persistent private scanner host passes harmless file, EICAR, checksum-mismatch, outage, lease and retry acceptance before the feature is called operational.

### EPIC-023 Review/templates/generation

- Document status approvals are enforced.
- Template versions are immutable and approved.
- Generated document records template/input snapshot and starts as draft.
- Packet generator produces table of contents, continuous page numbers and auditable print metadata without manual PDF editing.
- Thick complete packet fixture proves required sections are not silently omitted for length.

### EPIC-024 Evidence chain

- Evidence original, hash, source and custodian are recorded.
- Custody/access/export events are append-only.
- Hash mismatch triggers blocked integrity state.

### EPIC-025 E-signature

- Approved provider, signed webhook validation and idempotency exist.
- Executed result imports as immutable new version.
- Failed/expired/declined states are visible and audited.

## Client collaboration

### EPIC-030 Portal identity

- Invitation expiry, identity link, terms acceptance and revocation work.
- Portal RLS is separate from staff RLS.
- Revoked user cannot access data or generate links.

### EPIC-031 Portal sharing

- Explicit scanner-cleared version/object shares, expiry, revoke and acknowledgment work.
- Internal notes/strategy never appear in portal payload.
- Sharing a new internal version is not automatic.

### EPIC-032 Messaging/requests

- Internal and portal threads are separate.
- Sent messages are immutable.
- Client uploads are quarantined.
- Requests have due/completion/review state.
- Urgent/direct-office-contact rule is visible.

### EPIC-033 Portal appointments

- Approved event is shared to intended client only.
- Confirmation, cancellation and reschedule history are retained.
- Timezone is unambiguous.

## Billing

### EPIC-040 Arrangements/rates

- Hourly, fixed, retainer and non-billable configurations are versioned.
- Historical entries keep rate snapshot.
- Approval and role gates pass.

### EPIC-041 Time/expenses

- Entry, validation, approval, return/reject and revision history work.
- Invoiced items cannot be edited directly.
- Receipt access follows matter/financial permission.

### EPIC-042 Retainer ledger

- Credits/debits/adjustments are append-only.
- Transactional derived balance matches ledger.
- Unauthorized adjustment and negative-policy breaches are blocked.

### EPIC-043 Invoicing

- Draft/review/approve/issue/overdue/paid/void/credit-note states work.
- Issued snapshot and number are immutable.
- Decimal totals reproduce from lines.

### EPIC-044 Payments/receipts

- Manual reconciliation requires reference/evidence/authorized user.
- Provider event path, when enabled, verifies signature/idempotency.
- Receipt issues only from verified allocation.

### EPIC-045 Reports

- Definitions are documented.
- Queries are permission-filtered and paginated/export-controlled.
- Totals reconcile with source records.
- Daily and monthly management reports have large-text printable versions understandable without dashboard navigation.

## Governance and AI

### EPIC-050 Retention/legal hold

- Hold blocks eligible destruction.
- Disposition produces review queue, approval and report.
- No automated destruction before policy approval.

### EPIC-051 Exports/privacy requests

- Export has scope, reason, approval, expiry and download audit.
- Privacy request tracks verification, decision and response.
- Bulk unauthorized export fails.

### EPIC-052 Operational security

- Incident workflow, session/external-grant visibility, integration health, scanner health and backup status exist.
- Offboarding runbook is testable.
- Alerts cover public-form failure, scanner outage/backlog, suspicious authentication/authorization, deployment and backup failure without confidential payloads.

### EPIC-053 AI infrastructure

- Kill switch, approved provider configuration, matter-scoped retrieval, citations, audit and human-review state exist.
- Prompt-injection and cross-matter tests pass.

### EPIC-054 AI use cases

- One approved use case is evaluated with synthetic/staging data.
- Output is draft, source-linked and cannot autonomously act.
- Reviewer disposition and quality/safety metrics are recorded.

## Production readiness

### EPIC-060 Public launch content

- Verified-content register is approved for every published claim.
- Privacy/disclaimer/consent text has authorized review.
- Authentic team portraits and logo assets have approved identity/title/permission/provenance.
- Accessibility, responsive layouts, SEO metadata and public-form protection pass.
- Call, Email, Directions, Inquiry and Consultation actions are verified on a phone using the canonical office/contact bundle.
- Public pages do not contain development-state/software-project narrative.

### EPIC-061 Data import

- Source inventory, mapping, validation, staging, duplicate report and rollback exist.
- No raw uncontrolled production import.

### EPIC-062 Security/recovery validation

- Restore drill, penetration test, scanner recovery and incident exercise findings are resolved or accepted by authorized owner.
- Dedicated production rate-limit secret, monitoring and backup health are verified.

### EPIC-063 Cutover

- Production environment, admin MFA, monitoring, backups, scanner host, training, support ownership and rollback are confirmed.
- No unresolved critical/high security issue.
- Atty. Batalla, Dan and secretary role representatives complete the observed synthetic-data pilot, receive one-page guides and sign the paper/digital reconciliation checklist.
- Atty. Batalla identifies/prints a decision without help; Dan completes review/recommendation/print; secretary completes call/intake/folder/scan routines with review, draft recovery and safe uncertainty path.
- Printer, scanner, folder-label/QR and paper fallback procedures are verified before internal cutover.
