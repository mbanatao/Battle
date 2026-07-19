# Paper-First Office Adoption Plan

## Status and authority

This plan is a binding delivery companion to `28_OLD_SCHOOL_USER_EXPERIENCE_CONTRACT.md`. It converts the office's paper-first and low-technology reality into roadmap work, requirement IDs, screens, tests, training and release evidence.

The source operational research supplied by the owner is internal-only. It may inform workflow and verified-content review, but the source file, sensitive findings, personal data, conflicting contact details and unapproved public claims must not be copied into public assets or production seed data.

## Delivery principle

BatallaOS must be introduced as a safer extension of the existing office routine, not as a replacement that requires Atty. Batalla, Dan Tejada or the secretary to become software specialists. These are three distinct personas: Atty. Batalla is the final legal authority, Dan is a highly trusted and influential associate with a substantial professional/referral network, and the secretary is a separate older non-technology-oriented clerical user.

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
- **Dan's Desk:** Cases, Reviews, Recommendations, Relationships & Referrals, Knowledge, Hearings and Print.
- Secretary Quick Desk: New Client, Scan, Schedule, Print, Calls and Find Folder.
- Large readable text, high contrast, plain language, visible primary action and visible next owner.
- No icon-only critical actions, hover-only controls, technical IDs or dense generic dashboard.
- Personalized display is driven by approved profile and role configuration, never hard-coded as an authorization shortcut.

### Dan's Desk recognition standard

Dan is a highly trusted and influential associate with a substantial professional and referral network. He must experience the system as a professional associate's desk built around his legal contribution, recommendations, relationships and introductions—not as a generic employee dashboard or secretary workstation.

- Greet him by his familiar approved name and show the approved internal title prominently.
- Put **My Cases**, **Reviews for Me**, **Recommendations I Prepared**, **Relationships & Referrals**, **Hearings**, **Knowledge Notes** and **Print My Packet** above secondary administration.
- Label his authored review notes as **Dan's Recommendation** in the interface and printed packets.
- Show the client, matter number, next action and whether Atty. Batalla has reviewed the recommendation.
- Let Dan prepare, revise and print recommendations within his authorized matter scope without navigating technical configuration screens.
- Let Dan follow authorized introductions and referrals with visible provenance, next action and related intake/matter status without exposing his wider private network.
- Do not place New Client encoding, scanning, call logging or folder-finding in Dan's primary navigation; those belong to the separate secretary Quick Desk unless he deliberately performs a separately authorized task.
- Use respectful, mature visual treatment; do not use childish badges, points, rankings or fake titles.
- The black, gold and white calling-card treatment may inform internal visual accents. Its historical contact details must not be used; public contact actions use `30_VERIFIED_PUBLIC_CONTACT_DETAILS.md`.
- Recognition, professional influence, relationship strength and referral ownership must not grant broader contact/matter access, conflict authority, approval rights or administrative permissions than the role matrix allows.

### PR slice 2 — Print service and packet contract

- Shared server-side packet-generation service.
- Print preview before generation.
- Packet table of contents and continuous page numbering.
- Matter or intake identity on every page.
- Version date, confidentiality label, preparer, reviewer and print timestamp.
- Clear authorship for recommendations and a separate final-decision field for the authorized lawyer.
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
- A dedicated one-page **Dan's Desk Guide** covering opening a case, reviewing a packet, writing a recommendation, following an authorized introduction/referral, printing and checking whether Atty. Batalla acted on the recommendation.
- Synthetic practice scenarios for intake, conflict review, folder finding, scanning and printing.
- Observed usability session with the intended role representative.
- Record completion time, errors, assistance required and unresolved confusion.
- A workflow fails acceptance when the user must understand software terminology or check multiple screens to know what happens next.
- Dan's Desk fails acceptance when he cannot complete a normal review-and-print journey using only the one-page guide after initial orientation.

## Phase 1A minimum adoption journey

Phase 1A must prove the following with synthetic data:

1. A visitor can call, send a short message or submit a privacy-safe inquiry.
2. The secretary can create or locate the inquiry from the Quick Desk without navigating the full system.
3. The screen requests only the minimum first-contact information and warns against sending confidential documents too early.
4. The secretary can print an intake checklist and a list of documents to bring.
5. Staff can capture adverse parties, related entities, referral channel and any authorized referring/introducing contact with duplicate warnings and provenance.
6. The reviewing lawyer receives a complete printed or on-screen conflict packet with visible match reasons.
7. Dan can prepare and print a clearly attributed recommendation when assigned, without that recommendation becoming the final conflict decision.
8. Only the authorized lawyer can record the append-only final decision and reason.
9. Consultation scheduling remains blocked until the required clearance exists.
10. The secretary can print the confirmed consultation packet.
11. The Executive Command Center shows the decision, waiting client and next owner without requiring the lawyer to inspect several screens.
12. Dan's Desk shows whether his recommendation is pending review, accepted, returned for clarification or superseded and lets him follow authorized introductions/referrals without exposing unrelated contacts.

## Public identity and content controls

The following public identity and contact details are owner-confirmed and canonical:

- **Official office name:** Batalla & Associates, Law & Business Offices
- **Address:** 1371 Capt. Apolinario Street, Barangay Bangkal, Makati City, Philippines
- **Landline:** 8186 0356
- **Mobile:** 0968 184 1001
- **Email:** lawbatalla@gmail.com

The following four public service headings are also owner-confirmed and approved:

1. Legal Consultation
2. Document Review and Preparation
3. Notarial and Document-Related Inquiries
4. Civil and Other Legal Matters

The identity, contact details and approved service list are recorded in `30_VERIFIED_PUBLIC_CONTACT_DETAILS.md`. They replace conflicting historical name, address, phone and email references. Use the four service headings exactly as written; broader or more specific practice-area claims and service descriptions still require separate written approval.

Public launch remains blocked on:

- any public attorney/staff title or credential that has not separately passed verification;
- broader or more specific practice-area claims and service descriptions beyond the four approved headings;
- final legal/privacy copy and other release gates defined elsewhere.

The first public experience should put these ordinary-language actions before secondary marketing content:

- Call the Office
- Send a Message
- Get Directions
- Request an Appointment

Before launch, test the landline/mobile call links, email link and map destination on a real phone. Content updates require preview, authorized approval, phone-size verification, button testing and a content-log entry.

## Required evidence before internal rollout

- Role-specific screenshots with synthetic data.
- Dan's Desk screenshot showing the separate associate experience, authorized Relationships & Referrals area and printed recommendation packet with separate authorship and final-decision fields.
- Sample intake, conflict, consultation, matter and hearing packets.
- Packet completeness and page-number tests.
- QR/folder-location positive and forbidden-access tests.
- Scan retry/idempotency and wrong-matter tests.
- Printed one-page guides.
- Observed usability notes from Atty. Batalla, Dan or the secretary role representative.
- Dan review, authorized referral follow-up and print task completed without technical assistance after initial orientation.
- Parallel paper/digital reconciliation report.
- Rollback plan that permits the office to continue safely on paper.

## Non-goals

- Do not force every historical paper file into the system at once.
- Do not make OCR, AI, portal use or external integrations prerequisites for the first usable office workflow.
- Do not publish internal research content, personal information or unverified contact/credential claims.
- Do not remove paper until an authorized office decision approves a later transition.
- Do not confuse personalized recognition with legal authority or confidential-data access.
