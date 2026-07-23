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

- Coherent synthetic demo dataset (Release A item 6).
- Production rate-limit secret swap (operator action).
- Approved final logo assets (external).

## Releases B, C, D — not yet implemented

Tracked in `docs/CAPABILITY_REGISTER.md`. Highlights still to build:
Atty. Batalla decision queue and Print Center; paper-decision reconciliation;
secretary review-before-save/drafts/duplicate-protection/Needs Review/staff
selectors; Dan's Desk surfaces; Matter Cover Sheet; complete packet generation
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
