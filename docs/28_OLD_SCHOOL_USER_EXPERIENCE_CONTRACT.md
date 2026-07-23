# Old-School User Experience Contract

## Non-negotiable user reality

Batalla & Associates is an old-school law office. The primary users are not technology-savvy and must not be required to change their natural working habits to fit the software.

The system must adapt to them.

This is a binding product requirement, not a visual preference.

## Known users and working style

### Atty. Virgilio R. Batalla

- Prefers hard copy over soft copy.
- Will read thick paper files and lengthy printed records.
- Values preparation, discipline, completeness, accountability, and persistence.
- Must be able to review, annotate, approve, and print without navigating complex software.
- His primary screen is the Executive Command Center: large text, actual decision items, clear ownership, physical-folder state and printable summaries.
- Summary counts may orient him, but they must not replace the list of matters and decisions requiring action.
- His screen must provide a direct Print Center, not require him to discover print actions inside unrelated modules.
- The system must support a controlled paper-decision routine where another permitted person records a decision from a marked packet without losing the distinction between decision-maker and recorder.

### Devey Dan V. Tejada (Dan)

- Highly trusted and influential associate and long-standing adviser to Atty. Batalla, with a substantial professional and referral network.
- He is not the secretary, clerk or administrative-support persona and must not be assigned a clerical Quick Desk as his default experience.
- Carries significant institutional memory, practical office knowledge, professional relationships and recommendations that should be visibly attributed to him.
- His home experience is **Dan's Desk**, with large text and the primary choices: Cases, Reviews, Recommendations, Relationships & Referrals, Knowledge, Hearings and Print.
- The screen should greet him by name and display an approved internal title such as **Trusted Senior Associate**, subject to the firm's final title wording.
- Recommendations prepared by him should visibly say **Dan's Recommendation**, show when they were prepared, their revision/status, and print clearly in review packets for Atty. Batalla.
- Completed reviews, assigned cases and pending recommendations should be presented as professional responsibility and contribution—not as game points, childish badges or decorative rankings.
- Authorized professional introductions and referrals should preserve provenance, follow-up and related intake/matter status without exposing his broader contact network or using influence as permission.
- His Knowledge area is controlled institutional memory with author, source, approval, visibility and review date; it is not an automated lawyer or unrestricted chatbot.
- The existing black, gold and white calling-card style may guide his internal visual treatment, but card contact details and public title wording remain unverified until separately approved.
- Personal recognition never changes authorization: matter access, conflict decisions, approvals and other legal authority remain controlled by the approved role and permission matrix.

### Secretary and support staff

- The secretary is a separate older, non-technology-savvy office user; she is not Dan and Dan is not secretarial staff.
- Encoding and complex interfaces create operational risk.
- The secretary workflow must use clear single-purpose actions: New Client, Calls, Schedule, Scan, Print, and Find Folder.
- The system must prevent mistakes through constrained choices, confirmation, previews, duplicate checks, safe drafts and reversible correction paths.
- Important records follow **Write it down** → **Please check** → **Save and add to the office queue**.
- Familiar office names and approved portraits may support staff selection where they reduce recognition errors.
- Every secretary workflow must offer a safe **I'm not sure — send this for checking** path instead of forcing a guess.
- A successful save must not silently destroy the user's ability to understand what was saved or how to correct it.

## Public user reality

A prospective client should experience a real law office, not a software product demonstration.

- Public pages lead with verified office identity, approved services, authentic office/team imagery and ordinary-language contact actions.
- Internal architecture, development status and technical controls do not belong in the primary public narrative.
- Real team photography is preferred to stock legal imagery, subject to verified identity/title content and publication permission.
- Client Portal and Office Login are secondary secure-access actions; Call the Office and Request Consultation are primary.

## Design principle

**The office does not adapt to BatallaOS. BatallaOS adapts to the office.**

Technology must remain mostly invisible. The system should feel like a safer, faster extension of the office's existing paper workflow.

## Required interaction rules

1. Use plain language, not software jargon.
2. Prefer one primary action per screen.
3. Use large readable text, high contrast, generous spacing, and obvious buttons.
4. Avoid hidden gestures, hover-only actions, dense dashboards, nested menus, and icon-only controls.
5. Never require users to remember technical terms, record IDs, file paths, or status codes.
6. Always show the client name, matter number, responsible person, current status, physical-folder state where applicable, and next required action.
7. Important actions require a review screen before final confirmation.
8. Destructive or legally significant actions require explicit reason, lawyer approval where applicable, and audit history.
9. Save drafts automatically where safe, but never automatically file, send, approve, delete, or create a legal commitment.
10. Every important screen and workflow must have a printable version.
11. Printed output must be complete enough for Atty. Batalla to read without opening the software.
12. Paper and digital records must remain reconcilable through matter numbers, folder labels, QR codes, movement logs, print timestamps and daily reconciliation.
13. Error messages must explain what happened and what the user should do next in ordinary language.
14. Repeated information should be prefilled, but users must be able to review it before use.
15. The system should minimize typing through scanning, templates, structured choices, approved staff selectors and controlled defaults.
16. No workflow may depend on users checking multiple screens to know whether work is complete.
17. The system must clearly identify who owns the next action.
18. Training should be possible through printed one-page guides and on-screen examples.
19. Role-specific dignity and recognition must be visible without creating false authority, public claims or broader confidential access.
20. Dan's associate/network experience and the secretary's clerical Quick Desk must remain visibly and functionally separate.
21. Firm-facing pilot mode shows only working end-to-end workflows; roadmap labels and unfinished actions remain in a separate administrator/developer view.
22. Raw browser alerts, database errors and silent form resets are prohibited in critical office workflows.
23. A staff portrait or familiar name is a recognition aid only; authentication, role and matter authorization remain authoritative.
24. The matter workspace opens with a printable Matter Cover Sheet rather than requiring a user to interpret a generic dashboard.

## Print-first standard

Atty. Batalla may choose to read a complete file on paper regardless of thickness. Therefore the system must support:

- complete matter print packets;
- intake and conflict-review packets;
- consultation packets;
- hearing packets;
- full chronology;
- document and evidence indexes;
- task and deadline lists;
- internal review packets;
- billing statements and receipts;
- physical folder covers and movement slips;
- daily paper/digital reconciliation reports;
- monthly management reports.

Packet generation must preserve page numbers, matter identity, version dates, confidentiality labels, preparer, reviewer and print timestamp. Where Dan prepared a recommendation, the packet must clearly attribute it to him without implying that it is Atty. Batalla's final legal decision.

## Authentic team presentation standard

Real approved staff photography should create familiarity and trust without becoming promotional exaggeration.

- Use coordinated formal portraits with consistent crop, lighting and visual treatment.
- Public use requires approved name, title, biography, alt text and publication permission.
- Internal use may show familiar names and portraits only within existing authorization boundaries.
- Do not use fake courtroom scenes, cheap stock imagery, fabricated credentials or AI-looking staff portraits.

## Acceptance test

A feature fails this contract when:

- an experienced lawyer or secretary cannot use it without understanding software concepts;
- a user must adapt their office routine to the application rather than the application supporting the routine;
- important information cannot be printed clearly;
- the interface hides ownership or next steps;
- the workflow increases the chance of a legal or clerical mistake;
- a thick file cannot be produced as a complete, organized, readable packet;
- the system replaces judgment instead of supporting it;
- Atty. Batalla sees only counts or analytics when an actual decision list is required;
- Dan's recommendations lose authorship, are buried in a generic dashboard, or are presented as final lawyer approval;
- Dan is presented as secretary/support staff, or his relationship network is exposed, ranked or treated as authority;
- the secretary is forced through Dan's case/recommendation interface instead of her guided Quick Desk;
- the secretary must retype work after an ordinary interruption or guess when uncertain;
- a firm-facing pilot shows dead actions, developer labels or fake integrations;
- public pages describe the office primarily as a software system;
- real portraits are published without approved identity/title/permission;
- personalization grants permissions that the role and matter-access rules do not allow.

Every epic must state how it complies with this contract before it can be marked complete.
