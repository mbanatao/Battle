# Personalized Paper-First Implementation Report

Branch: `feat/personalized-paper-first-implementation`

This report tracks execution of the approved direction in
`docs/31_PERSONALIZED_PAPER_FIRST_MASTER_PLAN.md`. It is updated as coherent,
tested slices land. Local implementation is not production verification.

## Scope reality

The full plan spans Releases A–D plus the client portal — many weeks of work
across migrations, RLS, server actions, UI, print output, tests and runbooks.
Work proceeds in dependency order (A → B → C → D), committing verified slices.
This report reflects actual state, not intended state.

## Slice A1 — Release A foundation and honest public site (landed)

### Delivered

- **Verified firm identity single source of truth** — `src/lib/firm/identity.ts`
  encodes the owner-approved name, one canonical address, landline, mobile,
  email and the exact four service headings from
  `docs/30_VERIFIED_PUBLIC_CONTACT_DETAILS.md`, plus derived `tel:`, `mailto:`
  and directions links and approved-facts-only `LegalService` structured data.
  No historical address (Executive Building Center, Jupiter, Alfaro, Leviste)
  can reappear — a unit test forbids it.
- **Typed capability registry** — `src/lib/pilot/capability-registry.ts`
  separates firm **pilot** mode from admin/developer **roadmap** mode. Pilot
  mode removes planned/dead (`next_slice`) navigation entirely (not via CSS).
  Roadmap mode is server-gated (`BATALLA_ROADMAP_MODE=1`) and limited to
  `firm_admin` / `managing_partner`. Wired into `DashboardShell` and
  `RoleHome`; `RoleHome` enforces the pilot default itself.
- **Public website rewritten as a real law office** — new/updated pages: Home,
  Services, About the Office, Meet the Team, Contact. Navigation is
  Home / Services / About the Office / Meet the Team / Contact. Primary actions
  are Call the Office (`tel:+639681841001`) and Request Consultation (`/book`);
  secondary are Client Portal and Office Login. Verified address, phones, email
  and directions are published from the single source. Software-project and
  "building a website" language removed. `/practice-areas` redirects to
  `/services`.
- **Team content + portrait approval pipeline** — `src/lib/team/team-content.ts`
  with approval states (`draft`, `pending_approval`, `approved_internal`,
  `approved_public`, `withdrawn`) and `TeamPortrait`, `StaffIdentity`,
  `FallbackAvatar` components. Public surfaces render only `approved_public`.
  **No profile is approved for publication**, so Meet the Team shows an honest
  "profiles are being prepared" state. This is deliberate: a portrait was
  published and reverted previously; publication needs written approval.
- **Interim wordmark** — `BrandMark` no longer presents the generic scale icon
  as the official logo; it uses a restrained typographic monogram and is
  documented as interim pending approved logo assets.
- **Docs & rules** — this report, `docs/CAPABILITY_REGISTER.md`, permanent
  repository rules appended to root `CLAUDE.md`, and project skills under
  `.claude/skills/`.

### Verification (local)

- `pnpm typecheck` — pass (strict).
- `pnpm test:unit` — pass (20 files, 95 tests), including new
  `firm-identity`, `capability-registry`, `team-content` suites and updated
  `RoleHome` component test.
- `pnpm lint` — pass (`--max-warnings=0`).
- `pnpm build` — pass; `/services` and `/meet-the-team` render, `/practice-areas`
  redirects.
- Playwright `public-site.spec.ts` rewritten to assert the verified identity,
  primary actions, four services, unapproved-person gating and absence of
  software-project language. Browser-dependent; runs in CI.

### Not done in this slice (tracked)

- Production rate-limit secret swap (operator action).
- Approved final logo assets (external).

## Slice A2 — Synthetic demo dataset (landed, not DB-executed here)

`scripts/seed-demo.ts` seeds one coherent story with synthetic identities:
prospective client → public inquiry → intake with an adverse party → conflict
check + candidate → Dan recommendation (`ready_for_review`) → **pending**
Atty. Batalla decision (no `conflict_decision` yet, so the consultation stays
blocked) → consultation request → active portal grant → a `callback_needed`
office call → a physical folder registered, checked out to Dan and returned →
open + urgent tasks.

- Modeled on the proven `tests/e2e/global-setup.ts` mechanics (auth admin
  `ensureUser` + `psql` apply). Idempotent; dedicated demo firm id so it never
  clobbers the E2E pilot fixture. Column names, enum values and write-gate
  `set_config` calls (folders, office calls) verified against the migrations.
- The recommendation is inserted as `ready_for_review` — permitted by the
  lifecycle insert guard (`draft` or `ready_for_review` only).
- **Not executed** against Postgres in this environment (no local stack). It is
  type-clean (`pnpm typecheck`) and lint-clean (`pnpm lint`). Run against a
  local stack with:
  `pnpm dlx tsx scripts/seed-demo.ts` (needs `NEXT_PUBLIC_SUPABASE_URL`,
  `SUPABASE_SERVICE_ROLE_KEY`, `SUPABASE_DB_URL`). Demo password
  `demo-batalla-2026`.
- The quarantined document is added LIVE via the Secretary Scan-and-File station
  against matter `DEMO-2026-014`, not fake-seeded (capture goes through a
  controlled finalize RPC + scan-job enqueue; faking rows would break
  invariants).

## Slice B1 — Atty. Batalla decision queue (landed)

The Executive Command Center home now leads with **actual decision items**, not
just counts. `src/lib/dashboard/decision-queue.ts` builds the queue from intakes
in `conflict_review` that carry a preparer's recommendation; each item shows the
client, intake + inquiry references, the exact decision required, the preparer
and recommendation status (authorship shown **separately** from the decision),
urgency, how long it has waited, the next owner, and folder state, with
**Open Review** and **Print Packet** actions. Ordering is explainable — urgency,
then longest wait — never an opaque ranking.

- Pure builder (`buildDecisionQueue`, `formatWaited`) is unit-tested
  (`tests/unit/decision-queue.test.ts`): assembly, ordering, latest-recommendation
  selection, missing-data handling, duration formatting.
- `DecisionQueue` component + `RoleHome` integration (executive only);
  data fetched in `dashboard/page.tsx` via RLS-scoped queries.
- Verified: `pnpm typecheck`, `pnpm test:unit` (100 tests, 21 files),
  `pnpm lint`, `pnpm build` all green. Not production verified.

## Slice B2 — Print Center + shared packet chrome (landed)

- `src/components/print/PacketDocument.tsx`: shared packet chrome — office
  identity from the single source of truth, confidentiality marking, record
  identity, optional table of contents, generation/print timestamps, A4 print
  CSS with a running confidentiality footer and page numbering, and a
  preparer / reviewer / decision-maker signature block (authorship separate from
  the decision). `PacketSection` for deterministic numbered sections.
- Print Center index (`/dashboard/print`) lists only packets that generate
  today (pilot mode); the executive `print` action is now live so it appears in
  pilot mode.
- **Today's Decision Packet** (`/dashboard/print/today`) renders the decision
  queue through the shared chrome.
- Decision-queue fetch extracted to `src/lib/dashboard/decision-queue-data.ts`
  and shared by the home and the Print Center. Intake print packet header now
  uses the identity SSOT.
- Verified: typecheck, 100 unit tests, lint, production build (new
  `/dashboard/print` and `/dashboard/print/today` routes). Not production
  verified.

Still to build in Release B: remaining packet types + a print-audit event;
paper-decision reconciliation; secretary review-before-save / drafts / duplicate
protection / Needs Review / staff selectors + Print station; Dan's Desk surfaces.

## Slice B3 — Secretary Needs Review lane (landed)

Implements the approved "I'm not sure — send this for checking" escalation
(DEC-029) as a complete, controlled vertical.

### Delivered

- **Migration** `supabase/migrations/202607230001_secretary_needs_review.sql` —
  `needs_review_items` and append-only `needs_review_events`; enums for status
  (`open`, `assigned`, `in_review`, `resolved`, `cancelled`), reason (eight
  uncertainty reasons incl. `other`), source and event type. Firm-scoped, with
  `unique (id, firm_id)`, `unique (firm_id, created_by, idempotency_key)`,
  ownership keys, `row_version`, and check constraints (explanation required for
  `other`; assigned ⇒ reviewer; resolved ⇒ resolution+resolver+timestamp).
- **Authorization at the database** — RLS restricts reads to firm members
  (clients/portal users cannot see the office queue); a restrictive
  `require_permanent_user` policy excludes anonymous identities; GUC-gated write
  guards block all direct table writes and make events append-only and items
  undeletable. `can_create_needs_review` (office staff incl. secretary),
  `can_review_needs_review` (non-secretary office staff), and
  `can_resolve_legal_needs_review` (lawyers only) encode the role gates.
- **Controlled RPCs** (SECURITY DEFINER, `revoke all` then `grant execute` to
  `authenticated` only) — `create` (idempotent, retry-safe under concurrency),
  `assign`, `start`, `resolve` (legal questions lawyer-only), `cancel` (creator
  or reviewer). Every transition takes an expected `row_version` (optimistic
  concurrency → `40001` on stale), appends an immutable event, and writes a
  named `audit_events` row.
- **Server actions + validation** — `src/app/actions/needs-review-actions.ts`
  and `src/lib/validation/needs-review.ts` with Zod schemas, a mirrored
  transition helper, and ordinary-language error mapping (never leaks raw SQL,
  SQLSTATEs, or internal identifiers).
- **UI** — secretary review-before-save create flow (`/dashboard/needs-review/new`)
  with large controls, reason buttons, a "Please check before saving" step, and
  a stable idempotency key; reviewer queue (`/dashboard/needs-review`) with
  assign / start / resolve / cancel; legal questions show a lawyer-only notice
  to non-lawyers. Nav wired for reviewers (Executive, Dan's Desk) and the
  secretary's visible "Send for Checking".

### Verified locally

- ESLint, strict TypeScript, unit tests (`needs-review`, updated
  `workspace-presentation`), production build — green.

### Runs in CI (no local Postgres)

- `supabase/tests/database/needs_review.test.sql` (31 assertions): controlled
  create, allowed review, assignment, resolution, cancellation, idempotent
  retry, stale-version rejection, cross-firm denial, anonymous/client denial,
  non-reviewer-role denial, direct-write denial, append-only/no-delete history,
  permanent-user guard presence, per-transition audit.
- `tests/e2e/needs-review.spec.ts` — secretary review-before-save journey
  (gated by `E2E_AUTHENTICATED`).

### Not claimed

- Observed human usability with the actual secretary; production verification.
- In-workflow embedding of the escalation into New Client/Calls/Schedule/Scan
  (the next vertical: review-before-save + safe drafts).

## Slice B4 — Secretary review-before-save & safe drafts (Calls) (landed)

Begins embedding the DEC-029 secretary-UX safeguards into the actual workflows,
starting with the Calls desk.

### Delivered

- **Reusable safe-draft engine** — `src/lib/secretary/safe-draft.ts`: a
  `useSafeDraft` hook that autosaves form values to the browser (debounced) and
  offers them back after an accidental reload/timeout, plus pure helpers
  (`serializeDraft`/`parseDraft`/`isMeaningfulDraft`/`draftStorageKey`/
  `formatDraftSavedAt`) that are unit-tested. Only a non-empty form is treated as
  a recoverable draft; a successful save clears it.
- **Review-before-save on the Calls form** — the record flow is now
  write → **please check** → save: the secretary confirms a plain-language
  summary before anything is recorded. Ordinary-language validation messages;
  no raw database errors.
- **Embedded escalation** — a visible "Not sure about this call? Send it for
  checking" link routes into the Needs Review lane instead of guessing.

### Verified locally

- ESLint, strict TypeScript, unit tests (`safe-draft` + full suite, 125),
  production build — green.

### Runs in CI (authenticated fixture)

- `tests/e2e/secretary-safe-draft.spec.ts` — draft autosave survives a reload,
  is restored, and review-before-save still guards the save.
- Updated `authenticated-role-homes.spec.ts` callback journey to pass through
  the new review step.

### Not claimed

- The same pattern embedded into New Client, Schedule and Scan (next slices).
- Duplicate-contact detection and controlled staff selectors (later verticals).
- Observed usability; production verification.

## Slice B5 — Controlled staff/callback-owner selectors (Calls) (landed)

### Delivered

- **Reusable office-staff options** — `src/lib/secretary/office-staff.ts`:
  `getOfficeStaff` lists authorized active firm members with display names
  resolved from the accepted office invitation; the pure `buildStaffOptions`
  (dedupe, self-name preference, non-blank fallback, sorted) is unit-tested.
  Names are presentation only and never affect authorization.
- **Calls callback owner is now a controlled selector** — the free-text
  "Callback for" is replaced by a dropdown of office staff, minimizing typing,
  with a clear "Someone else (not listed)" option that reveals a name field and
  a visible "send it for checking" escalation into Needs Review.
- The Calls page fetches the staff list server-side and passes it to the form.

### Verified locally

- ESLint, strict TypeScript, unit tests (`office-staff` + full suite, 129),
  production build — green.

### Runs in CI (authenticated fixture)

- Updated `authenticated-role-homes.spec.ts` callback journey to drive the
  selector's "not listed" safe path.

### Not claimed

- Selectors on other secretary owner fields; duplicate-contact detection
  (next vertical); observed usability; production verification.

## Slice B6 — Secretary duplicate-contact protection (Intake parties) (landed)

### Delivered

- **Controlled, firm-scoped duplicate search** —
  `supabase/migrations/202607240001_contact_duplicate_search.sql` adds
  `search_contact_duplicates(p_firm_id, p_name, p_phone, p_email)`, a
  SECURITY DEFINER, `stable` function with `set search_path = pg_catalog,
  public`. It requires a permanent (non-anonymous) authenticated identity and
  `has_firm_role` in the office set
  (`firm_admin`/`managing_partner`/`partner`/`associate`/`paralegal`/`legal_secretary`),
  only ever returns the given firm's contacts, normalizes name/phone/email the
  same way the client does, and ranks matches (same phone → same email → same
  name → similar name). Execute is revoked from `public`/`anon`/`service_role`
  and granted to `authenticated` only.
- **Shared normalization helpers** — `src/lib/secretary/contact-duplicate.ts`
  (`normalizeName`/`normalizePhone`/`normalizeEmail`, `hasSearchableContact`
  guard mirroring the RPC, `contactHint` for a non-sensitive one-line summary),
  unit-tested.
- **Server actions** — `src/app/actions/intake-actions.ts` gains
  `findContactDuplicates` (membership-scoped RPC call, ordinary-language failure)
  and `addIntakeParty` now reuses a verified in-firm `existingContactId` when the
  secretary chooses one, else creates a new contact (with optional phone/email).
  (Also fixed a latent `contact.id` reference that would have thrown when reusing
  an existing contact.)
- **Review-before-duplicate UI** —
  `src/app/(dashboard)/dashboard/intakes/[id]/AddPartyForm.tsx` adds
  phone/email fields and a check step: on save it searches for look-alikes and,
  if any are found, shows "Is this someone the office already knows?" with
  **Use this person** (reuses the record) or **None of these — add as a new
  person** (deliberate new record). `alert()` is replaced by inline
  ordinary-language errors, and a failed check never silently creates a
  duplicate.

### Verified locally

- ESLint, strict TypeScript, unit tests (`contact-duplicate` + full suite),
  production build — green.

### Runs in CI (no local Postgres / authenticated fixture)

- `supabase/tests/database/contact_duplicate_search.test.sql` — phone/email/
  exact/similar matching, empty-query guard, cross-firm isolation, and
  anon/non-member/out-of-office-set denial plus the anon/service_role execute
  revocation.
- `tests/e2e/secretary-duplicate-contact.spec.ts` — self-contained duplicate
  warning + deliberate reuse journey (E2E-gated).

### Not claimed

- Duplicate protection on other capture surfaces (calls, scan, new client);
  fuzzy/transliteration matching beyond substring; observed usability;
  production verification.

## Releases B (remainder), C, D — not yet implemented

Tracked in `docs/CAPABILITY_REGISTER.md`. Highlights still to build:
paper-decision reconciliation; review-before-save/safe drafts extended to
New Client / Schedule / Scan; duplicate-contact detection and deliberate
resolution; Dan's Desk surfaces; Matter Cover Sheet; complete packet generation
and daily reconciliation; folder-exception set; local scanner test matrix;
monitoring/runbook/readiness artifacts.

## External blockers

- Persistent private scanner host (documents stay quarantined until provisioned
  and clean/EICAR acceptance passes).
- `PUBLIC_FORM_RATE_LIMIT_SECRET` in Vercel Production.
- Approved logo assets and approved team names/titles/portraits/biographies.
- Observed human usability sessions; penetration test; backup-restore drill.

## Operator next steps

1. Review and merge Slice A1.
2. Provide approved logo assets and any approved team publication records.
3. Set `PUBLIC_FORM_RATE_LIMIT_SECRET` in Vercel Production and re-run synthetic
   acceptance.
4. Approve build-out order for the synthetic demo dataset and Release B.
