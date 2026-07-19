# Paper-First Office Adoption Plan

## Status and authority

This plan is a binding delivery companion to `28_OLD_SCHOOL_USER_EXPERIENCE_CONTRACT.md`. It converts the office's paper-first and low-technology reality into roadmap work, requirement IDs, screens, tests, training and release evidence.

The source operational research supplied by the owner is internal-only. It may inform workflow and verified-content review, but the source file, sensitive findings, personal data, conflicting contact details and unapproved public claims must not be copied into public assets or production seed data.

## Delivery principle

BatallaOS must be introduced as a safer extension of the existing office routine, not as a replacement that requires Atty. Batalla, Dan Tejada or the secretary to become software specialists.

The first internal release must support a controlled parallel workflow:

```text
Call or short message
        -> secretary-assisted intake
        -> printed intake checklist
        -> conflict-review packet
        -> lawyer decision
        -> confirmed consultation
        -> matter number and physical-folder cover when opened
        -> scan/index/print with the same matter identity
```

No staff-facing release is complete when the digital record cannot be reconciled with the paper file.

## EPIC-004 — Paper-first office adoption foundation

EPIC-004 is an early cross-cutting foundation and a dependency of staff-facing legal workflows. Deliver it through focused PRs rather than one large interface rewrite.

### PR slice 1 — Role-specific navigation and usability primitives

- Atty. Batalla home: Today, Cases, Hearings, Review, Print and Monthly Report.
- Dan home: Cases, Reviews, Tasks, Knowledge, Hearings and Print.
- Secretary Quick Desk: New Client, Scan, Schedule, Print, Calls and Find Folder.
- Large readable text, high contrast, plain language, visible primary action and visible next owner.
- No icon-only critical actions, hover-only controls, technical IDs or dense generic dashboard.

### PR slice 2 — Print service and packet contract

- Shared server-side packet-generation service.
- Print preview before generation.
- Packet table of contents and continuous page numbering.
- Matter or intake identity on every page.
- Version date, confidentiality label, preparer, reviewer and print timestamp.
- Audit event for generation and reprint.
- Synthetic fixtures for thick multi-section packet tests.

### PR slice 3 — Physical-folder registry and movement

- Matter-linked folder identifier and configurable label format.
- QR code that resolves only after authenticated authorization.
- Cabinet, drawer, current holder, checkout time, expected return and movement history.
- Folder cover and movement-slip printing.
- Reconciliation screen that shows paper location and digital status together.

### PR slice 4 — Scan and assisted encoding station

- Single-purpose Scan screen with document preview, matter selection, classification and confirmation.
- Minimal typing through defaults, templates and controlled choices.
- Duplicate-warning and wrong-matter confirmation.
- Quarantine and review state before a scan becomes an approved matter document.
- Retry-safe scan session with no duplicate document/version on refresh.

### PR slice 5 — Training and observed usability

- Printed one-page guides for each role and each critical workflow.
- Synthetic practice scenarios for intake, conflict review, folder finding, scanning and printing.
- Observed usability session with the intended role representative.
- Record completion time, errors, assistance required and unresolved confusion.
- A workflow fails acceptance when the user must understand software terminology or check multiple screens to know what happens next.

## Phase 1A minimum adoption journey

Phase 1A must prove the following with synthetic data:

1. A visitor can call, send a short message or submit a privacy-safe inquiry.
2. The secretary can create or locate the inquiry from the Quick Desk without navigating the full system.
3. The screen requests only the minimum first-contact information and warns against sending confidential documents too early.
4. The secretary can print an intake checklist and a list of documents to bring.
5. Staff can capture adverse parties and related entities with duplicate warnings.
6. The reviewing lawyer receives a complete printed or on-screen conflict packet with visible match reasons.
7. Only the lawyer can record the append-only decision and reason.
8. Consultation scheduling remains blocked until the required clearance exists.
9. The secretary can print the confirmed consultation packet.
10. The Executive Command Center shows the decision, waiting client and next owner without requiring the lawyer to inspect several screens.

## Public contact and content controls

The public launch remains blocked until the office confirms one written canonical bundle:

- official office name;
- one current office address;
- primary phone number;
- primary email address;
- approved service list.

The first public experience should put these ordinary-language actions before secondary marketing content:

- Call the Office
- Send a Message
- Get Directions
- Request an Appointment

Content updates require preview, authorized approval, phone-size verification, button testing and a content-log entry.

## Required evidence before internal rollout

- Role-specific screenshots with synthetic data.
- Sample intake, conflict, consultation, matter and hearing packets.
- Packet completeness and page-number tests.
- QR/folder-location positive and forbidden-access tests.
- Scan retry/idempotency and wrong-matter tests.
- Printed one-page guides.
- Observed usability notes from Atty. Batalla, Dan or the secretary role representative.
- Parallel paper/digital reconciliation report.
- Rollback plan that permits the office to continue safely on paper.

## Non-goals

- Do not force every historical paper file into the system at once.
- Do not make OCR, AI, portal use or external integrations prerequisites for the first usable office workflow.
- Do not publish internal research content, personal information or unverified contact/credential claims.
- Do not remove paper until an authorized office decision approves a later transition.
