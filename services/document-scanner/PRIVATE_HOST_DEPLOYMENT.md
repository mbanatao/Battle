# Private scanner host deployment

This runbook deploys Battle's document scanner on a persistent private Linux host. The web application remains on Vercel; the scanner does not.

## Host requirements

- Linux host with Docker Engine and Docker Compose v2.
- At least 4 GB RAM available to ClamAV.
- Persistent outbound HTTPS access to the production Supabase project.
- No public inbound port for ClamD. Port 3310 must remain inside the Docker network.
- Local administrator access for patching, log review, and controlled restarts.

## 1. Select an immutable image

Use the digest printed by the successful **Private Scanner Image** GitHub Actions run. Do not deploy `latest` as the production identity.

```bash
export SCANNER_IMAGE='ghcr.io/mbanatao/battle-document-scanner@sha256:REPLACE_WITH_PUBLISHED_DIGEST'
```

Verify provenance against this repository before pulling:

```bash
gh attestation verify "oci://${SCANNER_IMAGE}" -R mbanatao/Battle
```

When the GitHub Container Registry package is private, authenticate with a dedicated package-read token stored only on the host:

```bash
printf '%s' "$GHCR_READ_TOKEN" | docker login ghcr.io -u "$GHCR_READ_USER" --password-stdin
```

The token needs package-read access only. It must not have repository-write or package-delete permission.

## 2. Prepare the secret environment

Copy only the deployment files to a root-owned directory such as `/opt/battle-scanner`:

- `docker-compose.production.yml`
- `.env.example` copied to `.env`

Set these values in `.env`:

```dotenv
SUPABASE_URL=https://ydyzokdndnhwjpibrsvu.supabase.co
SUPABASE_SERVICE_ROLE_KEY=REPLACE_ON_HOST_ONLY
DOCUMENT_BUCKET=matter-documents
SCANNER_WORKER_ID=batalla-private-clamav-01
SCANNER_PROVIDER=clamav-private
CLAMD_HOST=clamav
CLAMD_PORT=3310
CLAMD_TIMEOUT_MS=120000
SCAN_POLL_INTERVAL_MS=5000
HEALTH_PORT=8080
SCAN_ONCE=false
```

Protect the directory and secret:

```bash
sudo chown -R root:root /opt/battle-scanner
sudo chmod 700 /opt/battle-scanner
sudo chmod 600 /opt/battle-scanner/.env
```

Never put the Supabase service-role key in Vercel, GitHub variables, screenshots, chat, or the container image.

## 3. Start and verify the stack

```bash
cd /opt/battle-scanner
export SCANNER_IMAGE='ghcr.io/mbanatao/battle-document-scanner@sha256:REPLACE_WITH_PUBLISHED_DIGEST'
docker compose -f docker-compose.production.yml pull
docker compose -f docker-compose.production.yml up -d
```

ClamAV's first signature initialization can take several minutes. Confirm both containers are healthy:

```bash
docker compose -f docker-compose.production.yml ps
curl --fail http://127.0.0.1:8080/healthz
curl --fail http://127.0.0.1:8080/readyz
```

Review metadata-only logs:

```bash
docker compose -f docker-compose.production.yml logs -f --tail=200 scanner clamav
```

Do not publish the local health port through a reverse proxy or firewall rule.

## 4. Synthetic acceptance run

Do not use real client files until all steps pass.

1. Create or use a clearly synthetic matter.
2. Upload a harmless synthetic TXT or PDF through **Secretary Quick Desk → Scan and File**.
3. Confirm the document is `pending` and unavailable before the worker handles it.
4. Confirm the worker records a verified `clean` result, engine version, definition version, provider job ID, object SHA-256, worker ID, attempt number, and report SHA-256.
5. Confirm the clean document becomes downloadable only after that result.
6. Upload the official harmless EICAR antivirus test file into the synthetic matter.
7. Confirm the worker records `infected` and the document remains blocked.
8. Confirm `document_scan_events` and `audit_events` contain matching named events and report hashes.
9. Confirm no stale claim token or lease remains after terminal completion.
10. Remove the synthetic objects only after evidence has been recorded.

A failed scan must remain `error` and unavailable. Never edit a database row to force `clean`.

## 5. Updates and rollback

For each scanner update:

1. Wait for the image workflow to publish and attest a new digest.
2. Verify the new digest with `gh attestation verify`.
3. Run the synthetic clean and EICAR checks.
4. Change `SCANNER_IMAGE` to the new digest and recreate only the scanner service.
5. Preserve the prior verified digest for rollback.

```bash
export SCANNER_IMAGE='ghcr.io/mbanatao/battle-document-scanner@sha256:NEW_DIGEST'
docker compose -f docker-compose.production.yml up -d --no-deps scanner
```

Rollback uses the same command with the previous verified digest. Database migrations are forward-only; do not manually remove scan evidence or lease columns during an application rollback.
