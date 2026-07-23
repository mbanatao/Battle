---
name: batalla-role-authority
description: Role, authorship and authority separation for BatallaOS — Atty. Batalla decides, Dan recommends (never decides), the secretary records, personalization never grants access. Use when building role homes, recommendations, decisions, attribution or reconciliation.
---

# BatallaOS role authority

Authority is server-verified and separate from recognition.

## Read first

- `docs/04_ROLE_PERMISSION_MATRIX.md`
- `docs/03_WORKFLOWS.md` + `docs/23_STATE_MACHINES_AND_NUMBERING.md`
- `src/lib/dashboard/workspace.ts`, `src/lib/pilot/capability-registry.ts`

## Rules

- **Atty. Batalla** receives actual decision items and complete printed
  packets. Final legal decisions are his.
- **Dan** is a trusted, influential associate: his recommendation is visibly
  authored and tracked through its lifecycle (`draft → ready_for_review →
  returned → accepted → superseded`), but it is never the final decision and
  never visually impersonates one. Relationships/referrals preserve provenance
  without granting access or exposing his wider private network. Dan is not the
  secretary.
- **The secretary** records paper decisions as the recorder; the decision-maker
  remains the authorized lawyer. Store source packet/version, reason and paper
  reference; keep history append-only.
- Workspace profile, portraits and familiar names are presentation only. They
  never change firm/matter authorization, RLS or AAL requirements.
- Pilot mode hides capabilities a role cannot yet use; it never fakes authority.
