# Phase 1A Public Inquiry Controls

## Scope

This focused Phase 1A slice implements roadmap items 2–3 at the public-inquiry boundary. It covers `PUB-003`, `PUB-004`, `PUB-005`, `SEC-002`, `SEC-003`, `SEC-005`, `SEC-009` and WF-01 steps 1–2.

It does not complete EPIC-011, the full Phase 1A workflow or BatallaOS. This slice itself stops at the immutable public-inquiry boundary. The follow-on structured-intake slice now supplies the separate internal intake reference and party capture; conflict review, Dan's separately attributed recommendation, the lawyer's final decision, scheduling gates and printable packets remain later slices.

## Implemented behavior

- Each accepted inquiry receives a random public reference in the form `INQ-` plus 16 hexadecimal characters. It is intentionally non-sequential and is not an internal intake or matter number.
- The browser supplies a UUID idempotency key and keeps it across a failed retry. The database serializes matching keys and returns the original reference without inserting or rate-counting a duplicate.
- The exact review-draft consent identifier `inquiry-consent-review-v1` and consent timestamp are stored. Final legal/privacy copy remains blocked by `OPEN-006`.
- Original name, contact, subject, message, consent, public reference, idempotency and request-correlation fields are immutable after insertion. Authorized staff may still update operational fields such as status and assignment.
- The server generates a request correlation UUID. Inquiry audit rows carry only that request ID, not the form message or contact details.
- The route derives a SHA-256 HMAC from the trusted Vercel-forwarded source address using a server-only secret. The database stores the HMAC key and counter, never the raw address.
- A private, RLS-enabled fixed-window table atomically permits five distinct accepted attempts per source and firm in 15 minutes. The sixth returns HTTP `429` with `Retry-After`; idempotent replays still return the original reference.
- The mutation RPC is executable only by the server service role. Anonymous and authenticated Data API callers cannot bypass the Next.js route by supplying their own rate key.
- The hidden honeypot still returns the same generic acknowledgment without calling Supabase or revealing bot detection.
- Successful responses are `no-store` and display the write-down public reference without implying engagement.

## Data and security impact

Migration `202607200002_phase1a_public_inquiry_controls.sql` adds inquiry public-reference, consent-version, idempotency and request-correlation columns; a source-immutability trigger; a private rate-limit table; and the service-only inquiry function. Existing inquiry rows receive synthetic-safe random references, legacy consent labels and generated correlation/idempotency UUIDs.

Required server-only deployment values:

- `SUPABASE_SECRET_KEY` (or the legacy `SUPABASE_SERVICE_ROLE_KEY` fallback);
- `PUBLIC_FORM_RATE_LIMIT_SECRET`, at least 32 random characters.

No service key or rate-limit secret is exposed through `NEXT_PUBLIC_*`. No raw client address, real client fixture or original research dossier is stored in the repository.

## Verification

Local fast gates after implementation:

- `npm run lint` — passed.
- `npm run typecheck` — passed.
- `npm run test:unit` — 6 files and 22 tests passed.
- `npm run build` — passed after loading a workspace-only memory-telemetry shim because the container's Node runtime raises `ENOENT` from `process.memoryUsage()`; the repository build command and source were not modified.

The pgtap suite verifies RPC grants, private-table denial, reference format, idempotent replay, five-per-window enforcement, consent version, request correlation and original-submission immutability. Local execution was unavailable because the repository's pinned Supabase CLI binary exits with `SIGTRAP` in this workspace.

The Playwright journey was also locally unavailable because Chromium is absent and the browser installer receives a zero-byte archive through the workspace network proxy.

GitHub CI on commit `fe05b0f38a18b2276d099953c4124860acdc7a2e` supplied both missing gates:

- lint, unit tests, production build and strict types — passed;
- Supabase migrations and RLS tests — passed, `Files=1, Tests=25`, all successful;
- Playwright public smoke test — passed;
- Vercel preview deployment — passed.

The first database run exposed an unqualified `pgcrypto` function inside the intentionally empty RPC `search_path`. Follow-up commit `fe05b0f` schema-qualified `extensions.gen_random_bytes`; the full migration and 25-assertion regression suite then passed.

## Rollout and rollback

Apply the migration before deploying the route because the new application expects the new RPC signature. Configure both server-only secrets in each environment and redeploy. Verify an accepted synthetic inquiry, its displayed public reference, an idempotent replay and a throttled synthetic source before enabling public traffic.

Rollback must treat the application and migration as a pair. Before any live inquiry uses the new columns, the route may be reverted and the new function/table/columns removed in a reviewed rollback migration. After live use, preserve public references and audit correlation; disable the route or deploy a forward fix instead of dropping inquiry data. The private counter table contains replaceable HMAC counters and may be cleared during a controlled incident response without deleting inquiries.

## Remaining gates and risks

- Final privacy, disclaimer, intake consent and conflict language remain subject to `OPEN-006`; the current consent identifier is explicitly a review draft.
- The follow-on structured-intake slice now generates a separate internal intake reference linked to this public reference. Matter numbering remains a distinct unresolved gate and is never inferred from either value.
- Threshold configuration is currently the documented engineering default of five attempts per 15 minutes. Operational monitoring must validate it before public launch.
- Deployment secrets, GitHub database CI, browser verification and the broader Phase 1A workflow remain required.
