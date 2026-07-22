# Private ClamAV document scanner

This service is the real worker for Battle's fail-closed `document_scan_jobs` queue. It runs beside a private ClamAV daemon, downloads quarantined bytes with the Supabase service role, verifies the immutable size and SHA-256, scans the exact bytes with ClamD `INSTREAM`, and records a leased, verified result through the controlled database RPC.

It does **not** run on Vercel. Deploy it on a private office machine or private container host that stays online and can reach Supabase over HTTPS.

For production, use the attested GHCR image and immutable-digest procedure in [`PRIVATE_HOST_DEPLOYMENT.md`](./PRIVATE_HOST_DEPLOYMENT.md). The build-from-source commands below are for local development and controlled validation.

## Security boundary

- The ClamD TCP socket is exposed only to the internal Docker network. ClamD TCP has no encryption or authentication and must never be published to the internet.
- The Supabase service-role key exists only in the scanner host's local `.env` file or secret manager.
- Every claim carries a 15-minute lease and random claim token. A stale worker cannot submit after another worker reclaims the job.
- The worker recomputes object size and SHA-256 before scanning.
- Clean or infected results require ClamAV engine and definition evidence, a provider job ID, and exact object-checksum evidence.
- PostgreSQL computes and stores the final report SHA-256. The worker cannot choose that hash.
- Logs contain job/version identifiers and operational status, never document bytes or storage paths.
- Errors remain quarantined. No manual "mark clean" path exists.

## Host requirements

ClamAV's official Docker guidance recommends approximately 4 GB RAM because loading and refreshing signature databases is memory intensive. Use the current supported `1.4` LTS patch line pinned in `docker-compose.yml`, and review ClamAV security releases before upgrading.

## Start the private stack from source

```bash
cd services/document-scanner
cp .env.example .env
chmod 600 .env
# Fill SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY.
docker compose up --build -d
```

The first start may take several minutes while ClamAV initializes and updates signatures.

Local-only health checks:

```bash
curl --fail http://127.0.0.1:8080/healthz
curl --fail http://127.0.0.1:8080/readyz
```

View operational logs:

```bash
docker compose logs -f --tail=200 scanner clamav
```

## Controlled synthetic validation

Do not use real client files for the first run.

1. Upload a harmless synthetic PDF or TXT file through the Secretary Scan and File station.
2. Confirm it appears as quarantined/pending.
3. Start this stack with `SCAN_ONCE=true` for a one-job validation.
4. Confirm the version changes to clean and download becomes available.
5. Repeat with the official harmless EICAR antivirus test file in a dedicated synthetic matter.
6. Confirm the version becomes infected and remains unavailable.
7. Check `document_scan_events`, `audit_events`, `document_scan_jobs.report_sha256`, worker identity, engine version, definition version, provider job ID, and exact object SHA-256.
8. Remove the synthetic test objects after evidence is recorded.

Never bypass quarantine to make the validation pass.

## Backup and updates

The `clamav-definitions` volume preserves signature databases across restarts. Keep FreshClam enabled, monitor ClamAV security announcements, and patch to the newest supported release after a synthetic clean/infected regression run.

Official references:

- https://docs.clamav.net/manual/Usage/ClamdProtocol.html
- https://docs.clamav.net/manual/Installing/Docker.html
- https://docs.clamav.net/faq/faq-eol.html
