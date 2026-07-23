# Paper-First Office Adoption Plan

## Status and authority

This plan is a binding delivery companion to `28_OLD_SCHOOL_USER_EXPERIENCE_CONTRACT.md` and `31_PERSONALIZED_PAPER_FIRST_MASTER_PLAN.md`. It converts the office's paper-first and low-technology reality into roadmap work, requirement IDs, screens, tests, training and release evidence.

The source operational research supplied by the owner is internal-only. It may inform workflow and verified-content review, but the source file, sensitive findings, personal data, conflicting contact details and unapproved public claims must not be copied into public assets or production seed data.

## Delivery principle

BatallaOS must be introduced as a safer extension of the existing office routine, not as a replacement that requires Atty. Batalla, Dan Tejada or the secretary to become software specialists. These are three distinct personas: Atty. Batalla is the final legal authority, Dan is a highly trusted associate with a substantial professional/referral network, and the secretary is a separate older non-technology-oriented clerical user.

The first internal release must support a controlled parallel workflow:

```text
Call or short message
        -> secretary-assisted intake with review-before-save
        -> printed intake checklist
        -> conflict-review packet
        -> attributed Dan recommendation when assigned
        -> lawyer decision
        -> confirmed consultation
        -> matter number and physical-folder cover when opened
        -> scan/index/print with the same matter identity
        -> daily paper/digital reconciliation
```

No staff-facing release is complete when the digital record cannot be reconciled with the paper file.

## Pilot presentation rule

Firm-facing pilot mode shows only working end-to-end workflows. Disabled `Next slice` cards, fake integrations, empty modules and developer status labels remain in a separate administrator/developer roadmap view.

A demo may be truthful and limited. It may not be broad and misleading.

## EPIC-004 — Paper-first office adoption foundation

EPIC-004 is an early cross-cutting foundation and a dependency of staff-facing legal workflows. Deliver it through focused PRs rather than one large interface rewrite.

### Slice 1 — Role-specific navigation and usability primitives

- Atty. Batalla home: Today, Cases, Hearings, Review, Print and Monthly Report.
- **Dan's Desk:** My Cases, Reviews for Me, My Recommendations, Relationships & Referrals, Knowledge, Hearings and Print My Packet.
- Secretary Quick Desk: New Client, Calls, Schedule, Scan, Print and Find Folder.
- Large readable text, high contrast, plain language, visible primary action and visible next owner.
- No icon-only critical actions, hover-only controls, technical IDs or dense generic dashboard.
- Personalized display is driven by approved profile and role configuration, never hard-coded as an authorization shortcut.
- Pilot mode hides unfinished actions rather than labeling them as available office work.

### Slice 2 — Atty. Batalla decision queue and Print Center

- Replace count-first presentation with actual prioritized decision items.
- Show prospective client/client, reference, decision needed, Dan recommendation when present, urgency, physical-folder state and next owner.
- Provide direct print actions from the decision card.
- Implement Print Center for today's decisions, intake/conflict, consultation, matter, hearing, chronology, tasks/deadlines, document/evidence indexes, folder movements and monthly report.
- Support controlled paper-decision reconciliation while preserving decision-maker and recorder separately.

### Slice 3 — Dan's Desk completion

Dan must experience the system as a professional associate's desk built around legal contribution, recommendations, relationships and introductions—not as a generic employee dashboard or secretary workstation.

- Greet him by his familiar approved name and show the approved internal title prominently.
- Put **My Cases**, **Reviews for Me**, **My Recommendations**, **Relationships & Referrals**, **Hearings**, **Knowledge** and **Print My Packet** above secondary administration.
- Label his authored review notes as **Dan's Recommendation** in the interface and printed packets.
- Show client, matter number, next action, revision state and whether Atty. Batalla has reviewed the recommendation.
- Let Dan prepare, revise and print recommendations within authorized matter scope without navigating technical configuration screens.
- Let Dan follow authorized introductions/referrals with visible provenance, next action and related intake/matter status without exposing his wider private network.
- Make Knowledge a controlled, sourced and approved institutional-memory library.
- Do not place New Client encoding, scanning, call logging or folder-finding in Dan's primary navigation.
- Use respectful, mature visual treatment; do not use childish badges, points, rankings or fake titles.
- Recognition, professional influence, relationship strength and referral ownership must not grant broader access or approval rights.

### Slice 4 — Secretary mistake prevention and recovery

- Keep six large single-purpose actions.
- Important records follow **Write it down** → **Please check** → **Save and add to the office queue**.
- Use controlled staff selectors with familiar names and optional approved portraits instead of free-text assignment where possible.
- Format phone numbers and prefill repeated information.
- Search existing contacts and show duplicate candidates before creating another record.
- Auto-save safe drafts and restore after interruption.
- Provide ordinary-language error summaries without raw browser alerts or database messages.
- Provide a visible **I'm not sure — send this for checking** action.
- Correction after save must be reversible where safe or appended/attributed where the record is immutable.

### Slice 5 — Shared print service and packet contract

- Shared server-side packet-generation service.
- Print preview before generation.
- Packet table of contents and continuous page numbering.
- Matter or intake identity on every page.
- Version date, confidentiality label, preparer, reviewer and print timestamp.
- Clear authorship for recommendations and a separate final-decision field for the authorized lawyer.
- Audit event for generation and reprint.
- Synthetic fixtures for thick multi-section packet tests.
- Complete packet is preferred over artificially short output.

### Slice 6 — Physical-folder registry, movement and exceptions

- Matter-linked folder identifier and configurable label format.
- QR code that resolves only after authenticated authorization.
- Cabinet, drawer, current holder, checkout time, expected return and movement history.
- Folder cover and movement-slip printing.
- Reconciliation screen that shows paper location and digital status together.
- Handle label mismatch, missing/found, wrong location, multiple volumes, working copies, originals with court/client, offsite custody, damaged covers and archived retrieval.

### Slice 7 — Scan and assisted encoding station

- Single-purpose Scan screen with document preview, matter selection, classification and confirmation.
- Minimal typing through defaults, templates and controlled choices.
- Duplicate warning and wrong-matter confirmation.
- Quarantine and review state before a scan becomes an approved matter document.
- Retry-safe scan session with no duplicate document/version on refresh.
- Private scanner host deployment and clean/EICAR acceptance are required before download is presented as operational.

### Slice 8 — Matter Cover Sheet and daily reconciliation

- Redesign the matter workspace around a printable Matter Cover Sheet.
- Show matter identity, client, responsible lawyer, stage, next action/owner, deadline, confidentiality, matter team and physical-folder custody.
- Keep Cover Sheet, Chronology, Deadlines, Tasks, Documents, Evidence, Notes, Communications, Team, Paper Folder, History and Print Packet as clear sections.
- Produce a daily reconciliation report for folder custody, quarantine, unscanned paper, callbacks, consultations, pending decisions, Dan reviews and overdue work.

### Slice 9 — Training and observed usability

- Printed one-page guides for each role and each critical workflow.
- A dedicated one-page **Dan's Desk Guide** covering opening a case, reviewing a packet, writing a recommendation, following an authorized introduction/referral, printing and checking whether Atty. Batalla acted on the recommendation.
- Synthetic practice scenarios for intake, conflict review, folder finding, scanning, printing and daily reconciliation.
- Observed usability session with the intended role representative.
- Record completion time, errors, assistance required and unresolved confusion.
- A workflow fails acceptance when the user must understand software terminology or check multiple screens to know what happens next.
- The secretary journey fails when work is lost after an ordinary interruption or uncertainty forces a guess.
- Dan's Desk fails when he cannot complete a normal review-and-print journey using only the one-page guide after initial orientation.
- Atty. Batalla's experience fails when he cannot identify and print the item requiring his decision from the first screen.

## Phase 1A minimum adoption journey

Phase 1A must prove the following with synthetic data:

1. A visitor can call, send a short message or submit a privacy-safe inquiry.
2. The secretary can create or locate the inquiry from the Quick Desk without navigating the full system.
3. The screen requests only the minimum first-contact information and warns against sending confidential documents too early.
4. The secretary reviews the record before save and can recover an unfinished draft.
5. The secretary can print an intake checklist and a list of documents to bring.
6. Staff can capture adverse parties, related entities, referral channel and any authorized referring/introducing contact with duplicate warnings and provenance.
7. The reviewing lawyer receives a complete printed or on-screen conflict packet with visible match reasons.
8. Dan can prepare and print a clearly attributed recommendation when assigned, without that recommendation becoming the final conflict decision.
9. Only the authorized lawyer can record the append-only final decision and reason.
10. Consultation scheduling remains blocked until the required clearance exists.
11. The secretary can print the confirmed consultation packet.
12. The Executive Command Center shows the actual decision, waiting client, physical-folder state and next owner without requiring several screens.
13. Dan's Desk shows whether his recommendation is draft, pending review, accepted, returned or superseded and lets him follow authorized introductions/referrals without exposing unrelated contacts.
14. The office creates a paper folder, prints its cover, records checkout/return and reconciles the paper and digital record.
15. A scanned document remains quarantined until the private scanner returns verified clean evidence.

## Public identity, authentic photography and content controls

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

The identity, contact details and approved service list are recorded in `30_VERIFIED_PUBLIC_CONTACT_DETAILS.md`. They replace conflicting historical references.

Real approved team photography is a required personalization element. An owner-supplied formal principal portrait establishes the visual standard, but public use requires approved person mapping, name/title, biography, alt text and publication permission. Team imagery must be real, coordinated and professional; do not substitute fake staff, cheap stock imagery or AI-looking portraits.

Public launch remains blocked on:

- any public attorney/staff title or credential that has not separately passed verification;
- broader or more specific practice-area claims beyond the four approved headings;
- portrait-to-person mapping and publication permission not yet approved;
- final legal/privacy copy and other release gates defined elsewhere.

The public experience should put these ordinary-language actions before secondary marketing content:

- Call the Office;
- Request Consultation;
- Get Directions;
- Send an Inquiry;
- Email the Office.

Client Portal and Office Login are secondary secure-access actions.

Before launch, test telephone, email and map actions on a real phone. Content updates require preview, authorized approval, phone-size verification, button testing and a content-log entry.

## Controlled demonstration story

The sales pilot uses coherent synthetic data and proves:

1. inquiry/call;
2. secretary review-before-save;
3. Dan assignment and recommendation;
4. Atty. Batalla decision queue and print packet;
5. final lawyer decision;
6. consultation scheduling;
7. physical-folder cover and QR;
8. scan and quarantine;
9. explicitly limited client portal;
10. callback assignment/completion;
11. folder checkout/return.

The demo includes authentic branding and approved team imagery where publication is cleared. It contains no real client information, unfinished actions or fake-live integrations.

## Required evidence before internal rollout

- Role-specific screenshots with synthetic data.
- Atty. Batalla decision queue and Print Center evidence.
- Dan's Desk screenshot showing separate associate experience, Relationships & Referrals and printed recommendation packet with separate authorship/final-decision fields.
- Secretary review-before-save, draft recovery, duplicate warning and Needs Review evidence.
- Sample intake, conflict, consultation, matter and hearing packets.
- Packet completeness and page-number tests.
- QR/folder-location positive and forbidden-access tests.
- Folder exception and daily reconciliation evidence.
- Scan retry/idempotency, wrong-matter and private-scanner clean/EICAR tests.
- Printed one-page guides.
- Observed usability notes from Atty. Batalla, Dan and the secretary role representative.
- Parallel paper/digital reconciliation report.
- Rollback plan that permits the office to continue safely on paper.

## Release sequence

### Release A — Clean and honest sales presentation

- truthful capability register and current-state docs;
- dedicated production rate-limit secret;
- approved public identity, contact and services;
- law-office-first public copy;
- real approved team photography and Meet the Team structure;
- authentic logo/brand direction;
- no unfinished firm-facing actions;
- coherent synthetic demo data.

### Release B — Deep role personalization

- Atty. Batalla actual decision queue and Print Center;
- paper-decision reconciliation;
- secretary review, drafts, duplicate prevention, controlled selectors, Needs Review and Print;
- Dan My Recommendations, Relationships & Referrals, Knowledge and Print My Packet.

### Release C — Real paper-first pilot

- Matter Cover Sheet;
- complete packet generation;
- daily reconciliation and folder exceptions;
- operational private scanner;
- individual credentials and MFA enforcement;
- observed role sessions and corrections.

### Release D — Real-client readiness

- backup restoration;
- production authorization/negative-route testing;
- monitoring and incident procedures;
- retention/offboarding procedures;
- security review and penetration test;
- approved launch content and authorized sign-off.

## Non-goals

- Do not force every historical paper file into the system at once.
- Do not make OCR, AI, portal use or external integrations prerequisites for the first usable office workflow.
- Do not publish internal research content, personal information or unverified contact/credential claims.
- Do not remove paper until an authorized office decision approves a later transition.
- Do not confuse personalized recognition with legal authority or confidential-data access.
- Do not let billing, broad integrations, general-purpose AI or decorative analytics displace the personalized pilot.
