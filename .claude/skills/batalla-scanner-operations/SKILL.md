---
name: batalla-scanner-operations
description: Private document scanner rules for BatallaOS — quarantine-by-default, verified-clean gate on downloads, worker lease/identity, clean/EICAR/mismatch/retry testing, and honest deployment status. Use when working on the document-scanner service, upload/vault flows or scan orchestration.
---

# BatallaOS scanner operations

Uploaded documents are quarantined until a verified-clean scan exists. The
scanner is real code but not yet deployed to a persistent private host.

## Read first

- `services/document-scanner/README.md` and `PRIVATE_HOST_DEPLOYMENT.md`
- Migrations `..._document_scan_orchestration*.sql`,
  `..._private_clamav_scanner_worker.sql`
- `supabase/tests/database/document_scan_*.test.sql`

## Rules

- Downloads stay blocked unless the exact private object AND its SHA-256 have a
  verified-clean scan result. No bypass.
- The worker claims jobs with worker identity + lease token; reject stale
  workers; verify the object checksum before scanning.
- Completion paths are `clean` / `infected` / `error` with engine and
  definition evidence; scan events and audit events are append-only.
- Service-role access is confined to the worker path; ClamD stays off the
  public network.
- Local test matrix: deterministic build, health check, clean file, EICAR,
  checksum mismatch, lease expiry, interruption, retry, duplicate safety,
  backlog visibility, redacted logs, scanner-unavailable UI.
- **Do not claim production scanner deployment without real external evidence**
  (immutable image digest, provisioned host, clean/EICAR acceptance). Until
  then the capability is "Implemented but externally blocked".
