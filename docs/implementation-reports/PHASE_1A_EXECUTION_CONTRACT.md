# Phase 1A Execution Contract

## Purpose

Deliver the first complete, usable BatallaOS legal-office workflow:

`Public inquiry → staff review → party capture → conflict warning → lawyer decision → consultation scheduling`

This contract is subordinate to the BatallaOS master architecture and must preserve its print-first, case-centered, legally controlled design.

## Required role journey

```text
Call, short message or minimal web inquiry
  -> Secretary Quick Desk
  -> printed intake checklist
  -> party capture and duplicate warning
  -> lawyer conflict packet and decision
  -> secretary schedules only after clearance
  -> printed consultation packet and visible next owner
```

The journey must work without requiring Atty. Batalla, Dan or the secretary to understand database records, technical status codes or the full application navigation.

## Required deliverables

- Public inquiry form with privacy consent and no-attorney-client-relationship disclaimer.
- Phone/message-first contact actions and secretary-assisted encoding from the Quick Desk.
- Short-summary privacy rule and printable documents-to-bring checklist.
- Random public reference separate from internal office number.
- Database-backed rate limiting and honeypot protection.
- Staff inquiry queue and inquiry detail screen.
- Prospective-client, opposing-party, organization, alias, and related-party capture.
- Historical conflict candidate search with visible match reasons.
- Lawyer-only append-only conflict decision: clear, block, or request more information.
- Written reason and audit event for each conflict decision.
- Enforced inquiry state machine.
- Consultation scheduling blocked until conflict clearance.
- Assigned-lawyer overlap and double-booking prevention.
- Printable intake, conflict review, and consultation packets with record identity, page numbers, confidentiality, preparer/reviewer and print timestamp.
- Executive Command Center entries for pending decisions, waiting clients, and urgent consultations.
- Cross-firm isolation, matter-safe authorization, immutable history, safe errors, and rollback plan.
- Unit, integration, RLS/pgtap, and browser tests.
- Printed one-page role guides and observed usability evidence using synthetic data.
- Parallel paper/digital reconciliation and rollback evidence.

## Definition of done

The workflow is not complete because a form, table, migration, or dashboard exists. It is complete only when the entire journey works safely through the UI and database, passes CI, produces audit history and printable outputs, and cannot bypass lawyer approval.

## Public-content and source controls

The internal operational/research package supplied by the owner is not a public asset and must not be committed to public pages, production seed data or marketing content. Public launch remains blocked until the office confirms in writing its official office name, one address, primary phone, primary email and approved service list. Only separately approved facts enter `VERIFIED_CONTENT_REGISTER.md`.
