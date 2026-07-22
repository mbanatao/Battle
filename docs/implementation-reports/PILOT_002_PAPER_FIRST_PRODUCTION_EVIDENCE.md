# Pilot 002 — Paper-First Production Evidence

**Date:** 2026-07-22  
**Environment:** Production Supabase `ydyzokdndnhwjpibrsvu` and Vercel production target  
**Data classification:** Synthetic pilot data only  
**Application baseline:** `ab39587313c5850bf45fa9c9f3cf3b60541f654c` plus deployment marker `c233d3649e028c40116b964d02cd88a39d07a226`

## Purpose

This report records production evidence for the paper-first folder-custody slice and establishes the exact remaining boundary for document malware scanning. It does not claim that a human usability session or a private scanner-host acceptance run has occurred.

## Synthetic identities already active

| Role | Account | Production state |
|---|---|---|
| Managing lawyer | `lawbatalla@gmail.com` | Active managing partner / Executive Command Center |
| Associate | `markjohnsonbanatao888+dan@gmail.com` | Active associate / Dan's Desk |
| Legal secretary | `markjohnsonbanatao888+secretary@gmail.com` | Active legal secretary / Secretary Quick Desk |
| Client | `markjohnsonbanatao888+client@gmail.com` | Confirmed client account with one active matter grant |

The client is not a firm member.

## Synthetic matter

- Matter ID: `8f59d318-e428-42e0-b6e1-1c49171ece4a`
- Matter number: `PILOT-2026-001`
- Title: `Synthetic Client Portal Pilot`
- Dan and the secretary have contributor access.
- The synthetic client has one active, claimed portal grant for this matter.

## Production migration parity checked

The production migration ledger includes the paper-first and private-scanner migrations through:

- `physical_folder_registry`
- `physical_folder_rpc_privileges`
- `document_capture_sessions`
- `document_capture_immutable_versions`
- `private_clamav_scanner_worker`
- `private_clamav_claim_worker_identity`
- `document_scan_rpc_privilege_hardening`

## Controlled physical-folder registration

The secretary identity executed the production `register_physical_folder` security-definer RPC with an authenticated, permanent-user JWT claim.

Recorded folder:

- Folder ID: `a7d76d5d-65bc-43b8-8224-928875c121cb`
- Folder code: `PILOT-2026-001-V1`
- Volume: `1`
- Cabinet: `Cabinet A`
- Drawer: `Drawer 2`
- Shelf: `Pilot files`
- Note: synthetic production pilot folder; no real client data

The registration did not use a direct table insert. The controlled RPC verified permanent authentication and matter-operating access, inserted the current folder row, appended the initial movement row and wrote a named audit event.

## Custody transition evidence

The same secretary identity used `record_physical_folder_movement` for this exact sequence:

1. `in_storage` → `checked_out`
   - Holder: Atty. Batalla
   - Holder user ID: `f360560a-28ae-4186-8909-fc664afff2eb`
   - Future expected return time supplied
   - Synthetic checkout note recorded
2. `checked_out` → `in_storage`
   - Returned to `Cabinet A / Drawer 2 / Pilot files`
   - Holder and expected-return fields cleared
   - Synthetic return note recorded

Final folder state:

- Status: `in_storage`
- Row version: `3`
- Movement count expected: `3` (`registered`, `checked_out`, `returned`)

## Audit evidence

Three named audit events exist for the folder identity:

- `physical_folder.registered`
- `physical_folder.checked_out`
- `physical_folder.returned`

All three events are attributed to the legal-secretary production user and contain the matter ID, folder code, state transition and relevant location/holder evidence.

## Client isolation evidence

A production query was executed under the authenticated synthetic-client JWT claim. RLS returned:

```text
visible_physical_folders = 0
```

The client portal grant therefore does not expose internal paper-folder custody information.

## Document and scanner state

At the time of this evidence run:

- production documents: `0`
- production document versions: `0`
- production scan jobs: `0`
- no real or synthetic file bytes were introduced through direct database manipulation

The repository now contains:

- the real private ClamD worker;
- leased service-role job claims;
- exact object/checksum validation;
- verified clean/infected/error result recording;
- stale-worker rejection;
- hardened containers;
- an immutable GHCR publication workflow with provenance attestation;
- a private-host deployment and synthetic acceptance runbook.

The scanner remains **not operational** because no persistent private Docker host has been provisioned and validated. Vercel is intentionally not used for this long-running private scanner. Until a verified private host records a real `clean` result, document downloads remain fail-closed.

## Required next production evidence

1. Provision a private Linux host with Docker Compose v2 and approximately 4 GB RAM for ClamAV.
2. Store the production Supabase service-role secret only in the root-owned host environment.
3. Verify and deploy the attested scanner image by immutable digest.
4. Upload one harmless synthetic TXT or PDF through Secretary Quick Desk → Scan and File.
5. Prove `pending` and blocked before scanning, then verified `clean` and downloadable after scanning.
6. Upload the official harmless EICAR antivirus fixture.
7. Prove `infected` and permanently blocked.
8. Reconcile `document_scan_events`, `audit_events`, report hashes, worker identity, engine version and definition version.
9. Run the printed Atty., Dan, secretary and client observed-pilot checklists on mobile and desktop.
10. Rotate the shared pilot password to individual credentials and complete MFA before real client data.

## Conclusion

The production paper-folder registry, custody state machine, append-only movement history, named audit trail and client-isolation boundary are operating against synthetic data. The document pipeline remains correctly fail-closed. The next hard gate is not more scanner source code; it is provisioned private infrastructure plus synthetic clean/EICAR acceptance evidence.
