# EPIC-004 Implementation Report — Role-Specific Homes, Slice 1

## Status

**Implemented locally; CI, database migration and observed usability evidence are still required. EPIC-004 is not complete.**

## Requirements and decisions

- Epic: EPIC-004, paper-first office adoption foundation
- Requirements: PAP-001, PAP-002, PAP-003, PAP-013, PAP-014 and NFR-001..003
- Decisions: DEC-018, DEC-020 and DEC-024
- Open gate preserved: OPEN-021; `Trusted Senior Associate` remains an internal prototype title and is not public content

## Delivered in this slice

- A server-controlled `workspace_profile` on firm memberships with four values: role default, Executive Command Center, Dan's Desk and Secretary Quick Desk.
- Database constraints that permit Dan's Desk only for an associate, Secretary Quick Desk only for a legal secretary and the Executive Command Center only for an approved senior/admin role.
- Defensive application fallback when a stored workspace and firm role are incompatible.
- A large-text Executive Command Center with the exact primary choices: Today, Cases, Hearings, Review, Print and Monthly Report.
- A distinct Dan's Desk with the exact associate-centered choices: My Cases, Reviews for Me, My Recommendations, Relationships & Referrals, Hearings, Knowledge and Print My Packet.
- A distinct Secretary Quick Desk with the exact clerical choices: New Client, Scan, Schedule, Print, Calls and Find Folder.
- Profile-driven greetings. A person's name is not used to infer a role, workspace or permission.
- RLS-filtered role-relevant counts with a safe error state; a failed query displays an unavailable value rather than a false zero.
- Honest `Next slice` gates for actions whose schema or legally controlled workflow does not exist yet.
- Updated internal brand line using the approved office wording `Law & Business Offices`.

## Authorization and privacy impact

- `workspace_profile` is presentation-only and is not referenced by an RLS policy, matter-access function or approval predicate.
- Existing membership update policy keeps workspace configuration server/admin controlled; a regular associate cannot change their own setting.
- Matter and task counts continue through existing RLS. No cross-matter snippets are loaded.
- Dan's relationship/referral action remains gated until the permission-scoped relationship and referral data model is implemented. It does not fall back to the broader contact list.
- Recommendations, printing, scanning, conflict decisions and folder movement are not simulated by client-only buttons.

## Tests added

- `tests/unit/workspace-presentation.test.ts`
  - managing-partner default;
  - explicit Dan's Desk configuration;
  - secretary/Dan persona separation;
  - incompatible-workspace fallback;
  - proof that not every associate is personalized as Dan.
- `tests/components/RoleHome.test.tsx`
  - available versus later-slice actions;
  - visible recommendation/final-decision separation;
  - safe count-error presentation.
- `supabase/tests/001_rls_isolation.test.sql`
  - associate may read but may not change their workspace profile;
  - existing assigned-matter and unassigned-matter assertions run while the associate has the `dan_desk` presentation.

## Local verification

Passed:

```text
npm run lint          PASS
npm run typecheck     PASS
npm run test:unit     PASS — 5 files, 15 tests
npm run build         PASS — 25 routes compiled/prerendered
```

This container does not mount `/proc`, so the successful Next.js build used a local process-memory fallback preload. The fallback is not part of the repository or application runtime; GitHub CI must confirm the ordinary Node 22 build.

Not executable locally:

```text
npm run test:rls      NOT RUN — bundled Supabase CLI trapped before PostgreSQL started
npm run test:e2e      NOT RUN — Playwright browser binary unavailable; local Next server also requires the /proc workaround
```

The Supabase/RLS and browser jobs remain mandatory GitHub CI gates.

## Migration and configuration

Migration: `202607200001_epic004_role_workspaces.sql`.

Existing memberships receive `role_default`. The managing-partner and legal-secretary role defaults resolve to their simplified homes. Dan's membership must be deliberately assigned `dan_desk` through an authorized membership-administration operation; the UI never identifies Dan by comparing a name or email address.

## Rollout and rollback

Apply the migration before deploying application code that selects `workspace_profile`. Assign only synthetic pilot accounts first, verify each role home and keep the existing paper routine in place.

Rollback is additive and safe before wider use: return configured memberships to `role_default`, revert the application commit, then remove the constraint, column and enum only after confirming no dependent code remains. No legal record, matter or document row is changed by this slice.

## Remaining EPIC-004 work

- Data-backed attributed recommendation records and revision/status history.
- Permission-scoped relationship/referral follow-up and provenance.
- Shared print service and complete packet contract.
- Physical-folder registry and movement history.
- Scan/assisted encoding station.
- One-page guides, synthetic usability sessions and paper/digital reconciliation evidence.
- Real role-representative sign-off required by OPEN-020.
