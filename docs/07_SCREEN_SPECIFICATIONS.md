# Screen Specifications

Every screen needs loading, empty, error, permission-denied and success states; keyboard navigation; responsive layout; and test selectors for critical actions.

## Public site

### Home

- Premium legal-authority presentation using only approved content.
- Clear routes to inquiry and consultation request.
- No guarantees, rankings or unverified outcomes.
- Footer links to privacy and disclaimer.

### About / Practice Areas

- CMS-backed approved content.
- Draft content never leaks through metadata, static generation or API.
- Practice area cards remain hidden until approved descriptions exist.

### Inquiry form

Fields: full name, email, phone, preferred contact, subject, message, consent checkbox, hidden honeypot. Show relationship disclaimer before submit. Confirmation must not imply acceptance and must present the random public inquiry reference in large, copyable/write-down text without presenting it as an internal intake or matter number.

### Consultation request

Fields: identity/contact, preferred date, time window, mode, notes and consent. Requested slot is not confirmed until staff action.

## Staff dashboard

### Dashboard home

Widgets by permission:

- critical deadlines;
- overdue tasks;
- today’s events;
- new intakes;
- pending conflict decisions;
- documents awaiting review;
- billing attention;
- security alerts.

No cross-matter snippets without authorization.

### Atty. Batalla Executive Command Center

- Large-text questions and decisions rather than decorative widgets.
- Primary actions: Today, Cases, Hearings, Review, Print and Monthly Report.
- Shows what requires his decision, who prepared the recommendation, what clients are waiting and what deadline is urgent.
- Printed summary must remain complete without opening another screen.

### Dan's Desk

- Header greets Dan by his approved familiar name and displays the approved internal title, defaulting in prototypes to **Trusted Senior Associate**.
- The screen presents Dan as a highly trusted and influential associate with a substantial professional and referral network, never as secretary or clerical support.
- Primary actions: My Cases, Reviews for Me, My Recommendations, Relationships & Referrals, Hearings, Knowledge and Print My Packet.
- Each item shows client or matter identity, responsible lawyer, current status, due date and next action in large plain language.
- Recommendations authored by Dan display **Dan's Recommendation**, preparation/revision time and one of: Draft, Ready for Atty. Batalla, Returned for Clarification, Accepted, or Superseded.
- Relationships & Referrals shows only authorized professional contacts, introduction/referral provenance, follow-up status and the related intake or matter status the viewer may access.
- Network size, influence, referral ownership or relationship strength never grants access and must not be presented as a public claim or vanity ranking.
- A separate final-decision area identifies the authorized lawyer and cannot be completed merely by saving Dan's recommendation.
- Print preview shows Dan as preparer and the authorized lawyer as reviewer/decision-maker.
- Mature black/gold/ivory accents may echo the firm's calling-card heritage; no contact detail or public title is copied from an unverified card.
- No childish points, leaderboards, fake awards or decorative status claims.
- The screen must not query or reveal matters beyond Dan's approved role and matter access.
- Secretary Quick Desk actions do not appear as Dan's primary workflow unless he is separately authorized and deliberately performing a specific task.

### Secretary Quick Desk

- This is a separate experience for the older, non-technology-oriented secretary; it is not a reduced version of Dan's Desk and does not imply that Dan is secretarial staff.
- Six large single-purpose actions: New Client, Scan, Schedule, Print, Calls and Find Folder.
- Guided steps, previews, duplicate warnings and ordinary-language recovery instructions.
- No requirement to navigate the full dashboard for routine intake or paper-folder work.

### Unified inbox

Tabs: inquiries, consultation requests, portal requests and unassigned communications. Bulk actions are limited, audited and never include sensitive status decisions.

### Intake list and detail

Implemented bounded slice:

- The inquiry queue links each random public reference and subject to a protected inquiry detail.
- Inquiry detail displays the immutable original submission and consent record, clearly separates the public and internal identities, and shows either the linked intake or a three-step structured conversion form.
- The conversion form captures office summary, jurisdiction, urgency, additional people/organizations, aliases, contact details, proposed roles, potential adversity, relationship notes and one-item-per-line missing information. The signed-in authorized staff member becomes the owner; no title, personalization or relationship is accepted as an authorization input.
- The intake list is paginated at 50 records and shows reference, prospect, urgency, status, owner and creation time.
- Intake detail shows the prospect, source inquiry, summary, ownership, additional parties, aliases/contact details, missing information and the next controlled step. It explicitly states that the record is not a matter number, conflict clearance or engagement approval.

Remaining EPIC-011 work includes duplicate detection and existing-contact linking, referral channel and authorized referrer/introducer provenance, editable triage/status actions, filters by status/owner/urgency/date/source and the printable intake checklist/packet. Conflict status and decision surfaces belong to EPIC-012.

### Conflict review

- Search input snapshot.
- Candidate list grouped by contact, intake and matter.
- Match reasons and source links, permission-safe.
- Per-candidate disposition.
- Optional assigned senior-associate recommendation with visible authorship and revision history.
- Overall lawyer decision form with required reasoning.
- Recommendation and final lawyer decision are separate records and visual sections.
- Decision history cannot be edited in place.

### Contacts/organizations

- Search, filters, duplicate indicators.
- Detail tabs: profile, aliases, contact methods, addresses, relationships, matters and audit.
- Merge workflow requires review and preview of affected references.

### Matter list

Columns: matter number, title, client, responsible lawyer, status, confidentiality, next deadline and updated date. Restricted matters reveal no title to unauthorized users.

### Matter overview

- Header with matter number, title, status, confidentiality and responsible lawyer.
- Next critical actions.
- Client and party summary.
- Recent chronology and communications.
- Billing summary only for authorized roles.
- Access warning for restricted matters.

### Parties

Add/link contact, party role, adversity, counsel/representation. Changes audited.

### Team and access

Member, role, access level, expiry and sponsor. Highly restricted changes require AAL2 and confirmation.

### Chronology

Date/time, event, significance, source documents and author. Entries can be corrected through revision history, not erased.

### Tasks

Board/list views; filters by assignee, status, priority and due date. Task drawer supports dependency and completion evidence.

### Deadlines/events

Calendar and agenda views. Deadline editor requires source and confirmation. Changes show revision history.

### Documents

Folder tree, list, filters, upload, version history, scan state, classification, status and sharing. Download action generates signed URL on demand.

### Communications

Internal and portal-visible threads visually distinct. Message composer shows audience before send. Sent message is immutable.

### Time/expenses

Daily/weekly time entry, timer optional, expense receipts, approval queue and unbilled status.

### Billing

Arrangement, retainer ledger, draft invoices, approvals, issued invoices, payments and receipts. Issued documents are immutable.

### Close matter

Checklist with blockers, final billing, portal revocation/continuation, retention and legal hold. Requires lawyer approval and reason.

## Client portal

### Portal home

Only shared matters and open requests. No staff-only dashboard data.

### Matter view

Approved status summary, appointments, shared documents, messages, requests and billing. No internal chronology unless explicitly transformed into client-facing updates.

### Document view

Version/title, share date, download, acknowledgment or signature request. Signed URLs expire.

### Messages

Portal-visible threads only. Clear warning that urgent matters should use approved office channels; wording requires firm approval.

### Requests

Upload requested items into quarantine. Show status and due date.

### Invoices

Issued invoices, balance, allocations and receipts. Payment action appears only after provider implementation and approval.

## Administration

### Users and roles

Invite, role, status, MFA state, matter assignments and last access review. Sensitive changes require AAL2.

### Security

Active sessions summary, external grants, emergency access, exports, incidents, backup state and integration health.

### Audit

Filter by actor, event, object, matter, date and outcome. Audit records are read-only and redact sensitive payloads.

### Firm settings

Identity, offices, timezone, numbering, practice areas, templates, billing, reminders, retention, privacy notices and integrations. Each setting group has explicit permission and audit behavior.

## Screen acceptance baseline

A screen is not complete unless:

- route is protected correctly;
- data query respects RLS and pagination;
- all intended mutations exist and are authorized;
- validation and concurrency behavior are visible;
- audit events are written;
- tests cover success and forbidden cases;
- empty/loading/error/permission states exist;
- no placeholder buttons or false “coming soon” claims remain in the delivered epic;
- personalized titles or visual prominence do not expose additional data or bypass the permission model.
