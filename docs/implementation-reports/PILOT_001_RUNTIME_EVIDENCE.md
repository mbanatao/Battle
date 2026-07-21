# Pilot 001 — Production Runtime Evidence

**Date:** 2026-07-22  
**Environment:** Production  
**Application commit:** `5fe40c0c4e4dbd88fecbecdb641525f51d6074d9`  
**Production deployment:** Vercel `dpl_9vncHH392mmz9MQVQj7Xv21S3eV2` (`READY`)  
**Supabase project:** `ydyzokdndnhwjpibrsvu`  
**Data classification:** Synthetic pilot data only; no real client information

## Purpose

Verify that the production authentication, role assignment, workspace presentation inputs, matter access, client isolation, and the implemented Phase 1A intake-to-consultation workflow operate against the deployed database.

This run is runtime evidence, but it is **not yet observed browser-usability evidence**. The role checks and workflow mutations were executed through the production Supabase Auth and Data APIs using each synthetic user's real access token, so RLS and database triggers remained active.

## Synthetic identities verified

The credentials are kept outside the repository. The following exact-email identities authenticated successfully:

- Atty. Batalla — `managing_partner` / `executive_command_center`
- Dan pilot user — `associate` / `dan_desk`
- Legal secretary pilot user — `legal_secretary` / `secretary_quick_desk`
- Pilot client — client-portal identity only, with no firm membership

## Role and isolation verification

### Executive Command Center

The managing-partner account authenticated and could see the synthetic production queues expected by the current dashboard queries:

- 1 new inquiry
- 1 appointment request
- 1 open matter
- 1 urgent task
- 1 intake awaiting a final conflict decision before the workflow was advanced

### Dan's Desk

The associate account authenticated with the expected role and workspace profile and could see:

- 1 permitted open matter
- 1 assigned open task
- 1 conflict-review intake before the workflow was advanced

The matter appeared only after an explicit `matter_memberships` grant was created for the synthetic matter.

### Secretary Quick Desk

The legal-secretary account authenticated with the expected role and workspace profile and could see:

- 1 new inquiry
- 1 requested appointment
- 1 permitted synthetic matter after an explicit matter-membership grant

### Client portal

The pilot client authenticated and could see exactly one safe portal matter card:

- `PILOT-2026-001 — Synthetic Client Portal Pilot`

Negative isolation checks passed:

- direct internal `matters` rows visible to the client: 0
- internal `tasks` rows visible to the client: 0
- firm membership for the client: none

## Phase 1A runtime path verified

Synthetic intake: `INT-PILOT-DAN-001`  
Synthetic public inquiry reference: `INQ-DADAD00000000001`

The following production sequence completed successfully under the actual role tokens and database controls:

1. Dan created a recommendation as `draft`.
2. Dan moved the recommendation to `ready_for_review`.
3. Atty. Batalla moved the recommendation to `accepted`.
4. Atty. Batalla separately recorded the append-only final conflict decision as `clear`.
5. The intake moved from `conflict_review` to `cleared` through the enforced state machine.
6. A consultation was inserted for the cleared intake.
7. The database clearance trigger accepted the consultation because an authoritative `clear` decision existed.
8. The intake moved from `cleared` to `consultation_scheduled`.

Final verified state:

- recommendation status: `accepted`
- final conflict disposition: `clear`
- consultation status: `scheduled`
- intake status: `consultation_scheduled`

The production audit ledger includes `pilot.phase1a_runtime_verified` for this synthetic run.

## Supporting production data

The production pilot now contains:

- 3 active office memberships
- 1 active client portal grant
- 1 synthetic matter
- 2 synthetic inquiries
- 1 synthetic appointment request
- 1 synthetic Phase 1A intake
- 1 accepted recommendation
- 1 append-only clear decision
- 1 scheduled consultation
- 2 synthetic tasks

All seeded records are visibly marked synthetic in their names, descriptions, notes, or audit metadata.

## Security handling

Temporary operational verifier functions were disabled immediately after use and redeployed with JWT verification enabled. No password is stored in this repository or in this report.

The test did not weaken RLS, convert the client into a firm member, or use the workspace-profile field as an authorization input.

## Evidence still required before a real-office pilot

- Human-observed browser sign-in and navigation for all four roles on mobile and desktop.
- Screenshot or screen-record evidence that each role sees the correct home and no cross-role navigation leakage.
- Human completion of the inquiry, party capture, recommendation, decision, consultation, and print steps through the UI rather than the Data API.
- Negative browser checks for direct URL access to unauthorized matters and internal client data.
- A real private document upload followed by an actual malware scan result and audited download.
- Printed packet review by office staff for readability, pagination, and physical filing.
- One-page role guides and an observed staff usability session.
- Cleanup/rotation of shared pilot credentials before any real client information is introduced.

## Result

**PASS for production authentication, RLS-scoped role data, client isolation, and the implemented Phase 1A database workflow.**

**NOT YET COMPLETE for browser-observed usability, real document scanning, paper/digital reconciliation, or live-office adoption.**
