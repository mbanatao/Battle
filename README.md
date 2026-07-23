# Batalla & Associates Law Office OS

A secure public website and complete target law-office operating system built for **Batalla & Associates, Law & Business Offices** with Next.js, Supabase, Vercel and GitHub.

## Start here

- [`docs/MASTER_INDEX.md`](docs/MASTER_INDEX.md) — binding source-of-truth order
- [`docs/PROJECT_STATE.md`](docs/PROJECT_STATE.md) — honest current implementation state
- [`docs/31_PERSONALIZED_PAPER_FIRST_MASTER_PLAN.md`](docs/31_PERSONALIZED_PAPER_FIRST_MASTER_PLAN.md) — approved target experience and immediate release program
- [`docs/28_OLD_SCHOOL_USER_EXPERIENCE_CONTRACT.md`](docs/28_OLD_SCHOOL_USER_EXPERIENCE_CONTRACT.md) — binding paper-first user contract
- [`docs/29_PAPER_FIRST_ADOPTION_PLAN.md`](docs/29_PAPER_FIRST_ADOPTION_PLAN.md) — role, print, folder, scan, reconciliation and observed-pilot plan
- [`docs/00_MASTER_BUILD_BLUEPRINT.md`](docs/00_MASTER_BUILD_BLUEPRINT.md) — full product blueprint
- [`docs/15_IMPLEMENTATION_ROADMAP.md`](docs/15_IMPLEMENTATION_ROADMAP.md) — dependency-ordered build plan
- [`docs/16_DEFINITION_OF_DONE.md`](docs/16_DEFINITION_OF_DONE.md) — prevents placeholder/fake completion
- [`docs/BUILD_MANIFEST.json`](docs/BUILD_MANIFEST.json) — machine-readable release map

## Product direction

BatallaOS is not generic legal software or a CRM skin. It must feel like the firm's existing paper-first office strengthened by a quiet digital control system.

- Atty. Batalla receives actual decision items and complete printed packets.
- Dan receives a respected associate workspace with attributed recommendations, permission-scoped relationships/referrals, controlled knowledge and print workflows.
- The secretary receives six patient single-purpose routines with review-before-save, safe drafts, duplicate protection and a visible uncertainty/escalation path.
- The public site presents a real established law office with verified identity, approved services, authentic approved team photography and clear contact actions.
- Physical and digital records remain reconcilable.

## Current state

The repository contains a deployed and tested Phase 1 foundation, role-specific office homes, the inquiry-to-consultation workflow, paper-folder custody, assisted Scan and File capture, secretary call/callback handling, a matter-scoped client portal, MFA enrollment, account offboarding controls and signed-in session controls.

The immediate program is the personalized paper-first correction in `docs/31_PERSONALIZED_PAPER_FIRST_MASTER_PLAN.md`, not broad billing, integration or AI expansion. Read `docs/PROJECT_STATE.md`; documentation is not represented as completed functionality.

## Stack

- Next.js and React
- Supabase Auth, PostgreSQL, RLS and private Storage
- Vercel deployment
- GitHub source control and CI
- Claude for architecture/security review
- Codex for controlled implementation

## Prohibited regressions

Do not reintroduce Firebase, Firestore, Genkit, eMango, BarangayOS, public legal-document buckets, browser-exposed secrets, real client data in AI development prompts, build-error suppression, generic firm-facing `Next slice` cards, fake-live integrations or unverified public staff claims.

## Local setup

1. Create a Supabase project.
2. Copy `.env.example` to `.env.local` and configure the project URL and publishable key.
3. Apply `supabase/migrations` in order.
4. Create the first Supabase Auth user.
5. Edit and run `supabase/seed.sql` to assign the first `firm_admin` membership.
6. Run:

```bash
npm install
npm run dev
```

## Quality and security gates

```bash
npm run lint
npm run typecheck
npm run test:unit
npm run test:rls     # requires Docker/local Supabase
npm run test:e2e     # install Chromium first with npm run test:e2e:install
npm run build
```

See [`docs/26_TEST_INFRASTRUCTURE.md`](docs/26_TEST_INFRASTRUCTURE.md). GitHub CI runs unit tests, local Supabase pgTAP/RLS tests, scanner compilation/container build and public/authenticated browser journeys on pull requests and pushes to `main`.
