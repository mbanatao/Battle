---
name: batalla-paper-print
description: Print-first output rules for BatallaOS packets, cover sheets and slips — office identity, record identity, preparer/reviewer/decision-maker, print audit, A4 styling, no silent truncation. Use when building any printable output or packet generator.
---

# BatallaOS paper & print

Atty. Batalla reads complete printed packets, not analytics walls. Physical and
digital records must stay reconcilable.

## Read first

- `docs/29_PAPER_FIRST_ADOPTION_PLAN.md`
- `docs/07_SCREEN_SPECIFICATIONS.md` (print sections)
- `docs/18_DESIGN_SYSTEM.md`
- `src/lib/firm/identity.ts` (office identity for headers)

## Every packet includes

- Official office identity (from `FIRM_IDENTITY`).
- Packet title and record identity (matter/inquiry number).
- Confidentiality marking.
- Preparer, reviewer, and decision-maker where applicable — shown separately;
  authorship never impersonates the final decision.
- Version date, generation and print timestamps.
- Table of contents + deterministic section order for multi-section packets.
- Page numbering where technically supported.
- A print audit event.
- A4 print styling; no silent truncation of thick packets (add a thick-packet
  fixture when building generation).

Use the shared packet-generation system rather than per-page ad hoc print
markup once it exists.
