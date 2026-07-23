# Information Architecture

## Global application structure

### Public routes

Preferred public information architecture:

- `/` — Home
- `/services` — approved services
- `/about` — About the Office
- `/team` — Meet the Team
- `/contact` — verified office details and contact actions
- `/inquiry` — privacy-safe inquiry
- `/book` — consultation request
- `/privacy`
- `/disclaimer`
- `/portal/login` — secondary secure access
- `/login` — secondary office secure access

Existing `/practice-areas` may redirect to or remain a compatibility alias for `/services` until route migration is complete. Public navigation should use **Services**, not imply unverified legal specializations.

Primary public actions are **Call the Office** and **Request Consultation**. Client Portal and Office Login are visually secondary.

### Public content hierarchy

1. Verified office identity and authentic approved principal/team imagery.
2. Call and consultation actions.
3. Exact approved service headings.
4. About the Office.
5. Meet the Team with approved identity/title/biography/portrait records.
6. Contact details and directions.
7. Inquiry, privacy and legal limitations.
8. Secondary secure access.

The public site must not lead with internal architecture, development status or technology-stack explanations.

### Staff routes

- `/dashboard`
- `/dashboard/inbox` — unified inquiries, consultation requests, Needs Review and client requests
- `/dashboard/inquiries`
- `/dashboard/intakes`
- `/dashboard/conflicts`
- `/dashboard/consultations`
- `/dashboard/calls`
- `/dashboard/contacts`
- `/dashboard/organizations`
- `/dashboard/matters`
- `/dashboard/matters/[matterId]/*`
- `/dashboard/folders`
- `/dashboard/scan`
- `/dashboard/calendar`
- `/dashboard/tasks`
- `/dashboard/documents`
- `/dashboard/communications`
- `/dashboard/print` — role-aware Print Center/Station
- `/dashboard/time`
- `/dashboard/billing`
- `/dashboard/reports`
- `/dashboard/content`
- `/dashboard/settings/team`
- `/dashboard/security`
- `/dashboard/account/security`
- `/dashboard/admin/audit`
- `/dashboard/settings`

The exact current route may differ during migration, but the screen names and role entry points must follow the approved user experience.

### Presentation modes

#### Firm-facing pilot mode

- Shows only working end-to-end routes/actions.
- No disabled roadmap cards, `Next slice` labels, fake integrations or developer state.
- Used for the sales demonstration and observed office pilot.

#### Roadmap/admin mode

- Restricted to approved administrators/developers.
- May expose planned modules, implementation state and release evidence.
- Presentation mode never grants authorization.

### Role-specific home variants

- **Atty. Batalla:** decision-centered Executive Command Center with actual prioritized decisions and Print Center.
- **Dan:** associate-centered Dan's Desk with My Cases, Reviews for Me, My Recommendations, Hearings, Knowledge, authorized Relationships & Referrals and Print My Packet.
- **Secretary:** separate Quick Desk for New Client, Calls, Schedule, Scan, Print and Find Folder, with review-before-save, drafts, duplicate protection and Needs Review.

Dan's relationship/referral view is built from permission-filtered contacts, organizations, relationships and intake attribution. It is not a second contact database, a public directory or a source of authorization. The Secretary Quick Desk is not Dan's default navigation and Dan's Desk is not the secretary's workflow.

### Client portal routes

Use a visually and technically separate route group:

- `/portal`
- `/portal/matters`
- `/portal/matters/[matterId]`
- `/portal/documents`
- `/portal/messages`
- `/portal/appointments`
- `/portal/requests`
- `/portal/invoices`
- `/portal/profile`

Portal routes expose only explicitly granted and client-safe objects.

## Matter workspace sections

The matter route begins with a **Matter Cover Sheet**, not a generic dashboard.

1. Cover Sheet
2. Parties
3. Team and Access
4. Chronology
5. Deadlines and Events
6. Tasks
7. Documents
8. Evidence
9. Notes
10. Communications
11. Paper Folder
12. Client Sharing
13. Time and Expenses
14. Billing
15. History/Audit
16. Print Packet
17. Close Matter

The cover sheet keeps matter number/title, client, responsible lawyer, stage, next action/owner, next deadline, confidentiality and physical-folder location/current holder visible.

Sections must be permission-aware. A hidden section is not authorization; database policies remain authoritative.

## Object hierarchy

```text
Firm
├── Office identity and locations
├── Approved public content
│   ├── Services
│   ├── Team profiles
│   │   ├── Approved names/titles/biographies
│   │   └── Portrait assets/approval metadata
│   └── Contact and legal notices
├── Members, roles and workspace profiles
├── Contacts and organizations
│   └── Relationships/referrals/provenance
├── Inquiries, consultation requests and Needs Review
├── Intakes and conflict checks
│   ├── Parties/aliases
│   ├── Dan recommendations
│   └── Final lawyer decisions
├── Matters
│   ├── Cover sheet
│   ├── Parties
│   ├── Matter members
│   ├── Events/deadlines
│   ├── Tasks
│   ├── Notes/chronology
│   ├── Documents/evidence
│   ├── Communications
│   ├── Physical folders/movements
│   ├── Print packets
│   ├── Time/expenses
│   ├── Invoices/payments
│   └── Portal shares
├── Office calls/callbacks
├── Scan jobs/quarantine
└── Audit/security/operations
```

## Global search

Search is permission-filtered and grouped by entity:

- Matters: number, title, docket/reference, court/agency.
- Contacts: name, alias, organization, email, phone.
- Documents: title, tags, OCR text only where authorized.
- Tasks/events: title and matter.
- Communications: subject and approved searchable text.
- Physical folders: folder code, matter number, approved location and holder.
- Calls: caller, telephone, subject and callback owner.
- Invoices: invoice number, client and matter.

Search results must never expose snippets for unauthorized objects. Conflict search is separate from normal search because it has broader approved access and special logging.

## Role information priority

### Atty. Batalla

1. Decisions requiring his action.
2. Dan recommendations awaiting review.
3. Urgent deadlines/hearings.
4. Waiting clients/consultations.
5. Physical-folder exceptions.
6. Print packet actions.
7. Monthly office summary.

### Dan

1. Reviews assigned to him.
2. His open matters/tasks.
3. Recommendations by status.
4. Hearings/deadlines.
5. Authorized relationship/referral follow-up.
6. Knowledge review.
7. Print My Packet.

### Secretary

1. New Client.
2. Calls to return.
3. Appointment requests.
4. Scan and File.
5. Print.
6. Find Folder.
7. Needs Review.
8. Daily reconciliation.

## Naming conventions

- Public navigation uses “Services,” not “Practice Areas,” until broader legal-specialty content is approved.
- Use “Matter,” not “Case,” as the broad object; litigation matters may have docket/case numbers.
- Familiar role-home labels may use “My Cases” when that wording is clearer to Dan/Atty. Batalla, while the canonical data object remains Matter.
- Use “Contact” for person/organization CRM records.
- Use “Prospective Client Intake” before engagement.
- Use “Client Portal” only after approved engagement and invitation.
- Use “Archive” or “Close,” not delete, for legal records.
- Use “Needs Review,” not technical exception/status terminology, for secretary uncertainty.
