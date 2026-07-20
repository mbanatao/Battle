# Phase 1A Execution Contract

## Purpose

Deliver the first complete, usable BatallaOS legal-office workflow:

`Public inquiry → staff review → party capture → conflict warning → senior-associate recommendation where assigned → lawyer decision → consultation scheduling`

This contract is subordinate to the BatallaOS master architecture and must preserve its print-first, case-centered, legally controlled design.

Phase 1A is also the first adoption proof for the old-school office. It must work as a secretary-assisted, paper-compatible journey rather than requiring Atty. Batalla, Dan or support staff to navigate a generic software dashboard. Dan is a highly trusted and influential associate with a substantial professional/referral network, not the secretary; the older non-technology-oriented secretary remains a separate user with a separate Quick Desk.

## Required deliverables

- Public inquiry form with privacy consent and no-attorney-client-relationship disclaimer.
- Phone-first public actions: Call the Office, Send a Message, Get Directions and Request an Appointment.
- Random public reference separate from internal office number.
- Database-backed rate limiting and honeypot protection.
- Secretary Quick Desk with New Client, Calls, Schedule, Print and Find Folder actions relevant to this journey.
- Staff inquiry queue and inquiry detail screen.
- Prospective-client, opposing-party, organization, alias, and related-party capture.
- Referral channel and authorized referrer/introducer attribution with provenance, confidentiality and follow-up status.
- Historical conflict candidate search with visible match reasons.
- **Dan's Desk** when Dan is assigned: Reviews for Me, My Recommendations, Relationships & Referrals and Print My Packet using large text and plain language; no secretary Quick Desk as his default workflow.
- A separately stored and visibly attributed **Dan's Recommendation** with revision history and status: Draft, Ready for Atty. Batalla, Returned for Clarification, Accepted, or Superseded.
- The recommendation must never satisfy the final conflict-decision gate or imply that Dan's internal title changes his authorization.
- Lawyer-only append-only final conflict decision: clear, block, or request more information.
- Written reason and audit event for each conflict decision.
- Enforced inquiry state machine.
- Consultation scheduling blocked until conflict clearance.
- Assigned-lawyer overlap and double-booking prevention.
- Printable intake, conflict review, Dan recommendation where present, and consultation packets.
- Printed list of documents to bring using approved plain-language templates.
- Executive Command Center entries for pending decisions, waiting clients, urgent consultations and who prepared each recommendation.
- Cross-firm isolation, matter-safe authorization, immutable history, safe errors, and rollback plan.
- Unit, integration, RLS/pgtap, and browser tests.
- Negative tests proving Dan's personalized title, professional influence, referral ownership and dashboard do not expose unauthorized contacts or matters or grant the final lawyer-decision action.
- Persona-separation tests proving Dan is not routed through secretary intake/scan/folder tasks and the secretary is not routed through Dan's case/recommendation workspace.
- Printed one-page guides for the secretary, Dan and Atty. Batalla portions of the journey.
- Observed synthetic-data usability session and paper/digital reconciliation checklist before internal cutover.

## Current implementation coverage

The merged foundation and current structured-intake slice now provide:

- public inquiry capture with a random public reference, consent-version record, immutable source fields, idempotency, request correlation, private database throttling and a silent honeypot;
- distinct Atty. Batalla, Dan and secretary workspace presentations, with Dan treated as a trusted associate rather than the secretary and with presentation separated from authorization;
- protected inquiry queue/detail and a three-step secretary-compatible conversion form;
- a separate random internal intake reference that is explicitly not a matter number;
- transactional/idempotent creation of the prospect contact, intake, prospect/additional parties, organizations, aliases, relationship notes, missing-information list and current staff owner;
- protected, paginated intake list and intake detail with linked public identity and next-step guardrails; and
- request-correlated audit insertion, RLS, direct-insert denial and safe server-action errors.

This is a bounded portion of EPIC-011, not Phase 1A completion. Duplicate/existing-contact linking, formal referral attribution, triage/status actions, conflict search, Dan's separately attributed recommendation, lawyer decision, scheduling gates, printing, one-page guides, observed usability and paper/digital reconciliation remain required.

## Required Phase 1A packet identity

Every generated packet must show:

- public reference where appropriate and separate internal intake/matter reference;
- client/prospect name;
- current status and next owner;
- preparer and reviewer;
- recommendation author and recommendation status where applicable;
- authorized final decision-maker separately from recommendation author;
- confidentiality label;
- version date;
- continuous page number;
- print timestamp.

## Public content gate

The following public identity, contact and service details are approved for implementation from `docs/30_VERIFIED_PUBLIC_CONTACT_DETAILS.md`:

- Official office name: **Batalla & Associates, Law & Business Offices**
- Address: **1371 Capt. Apolinario Street, Barangay Bangkal, Makati City, Philippines**
- Landline: **8186 0356**
- Mobile: **0968 184 1001**
- Email: **lawbatalla@gmail.com**

Approved public services:

1. Legal Consultation
2. Document Review and Preparation
3. Notarial and Document-Related Inquiries
4. Civil and Other Legal Matters

The public site and contact actions must use these values and exact service headings consistently and must not fall back to conflicting historical names, addresses or calling-card contact values.

The four-service public list is approved. Public launch remains blocked on any professional title or credential that has not separately passed verification, broader or more specific practice-area claims or service descriptions, final legal/privacy copy and other release gates defined elsewhere. The internal research package remains an internal verification source and is not production content.

Before launch, verify on a real phone that the call action, email action and directions destination work. The final landline area-code/international formatting remains a small approval/test item; until then display the owner-provided `8186 0356`.

Calling-card imagery may inform the black/gold/white visual heritage, but names and titles taken from an old card are not automatically current public facts.

## Definition of done

The workflow is not complete because a form, table, migration or dashboard exists. It is complete only when the entire journey works safely through the UI and database, passes CI, produces audit history and printable outputs, keeps Dan's recommendation separate from the lawyer's final decision, and cannot bypass lawyer approval.

The pilot also fails when:

- the secretary cannot complete intake and print instructions from the Quick Desk;
- Dan is presented as secretary/support staff or cannot review, prepare a recommendation, follow an authorized referral and print using his one-page guide after initial orientation;
- the secretary is forced to navigate Dan's cases, recommendations or relationship network to complete clerical work;
- Atty. Batalla must inspect several screens to understand the client, conflict warning, Dan's recommendation and required decision;
- the paper packet and digital record cannot be reconciled using the same identity;
- personalized display names, titles, professional influence, relationship strength or referral ownership change authorization behavior;
- the office has no safe paper fallback and rollback procedure.
