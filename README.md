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
- Vercel deployment, Vercel Analytics and Speed Insights
- PostHog product analytics on public marketing pages (consent-gated)
- GitHub source control and CI
- Claude for architecture/security review
- Codex for controlled implementation

## Prohibited regressions

Do not reintroduce Firebase, Firestore, Genkit, eMango, BarangayOS, public legal-document buckets, browser-exposed secrets, real client data in AI development prompts, build-error suppression, generic firm-facing `Next slice` cards, fake-live integrations or unverified public staff claims.

## Local setup

1. Create a Supabase project.
2. Copy `.env.example` to `.env.local` and configure the project URL and publishable key. Optionally set `NEXT_PUBLIC_POSTHOG_PROJECT_TOKEN` to enable analytics locally (see [Analytics (PostHog)](#analytics-posthog)).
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

## Analytics (PostHog)

Privacy-conscious product analytics runs **only on public marketing pages**. It
is deliberately isolated from every authenticated, internal or sensitive
surface, and never starts until the visitor accepts a consent notice. The
existing Vercel Analytics and Speed Insights integrations are unaffected.

### Setup

1. In PostHog, open **Project settings → Project API key** and copy the
   **public project token** (`phc_...`). Never use a personal API key
   (`phx_...`) — it must never reach the browser.
2. Set the environment variables:

   ```bash
   NEXT_PUBLIC_POSTHOG_PROJECT_TOKEN=phc_your_public_project_token
   NEXT_PUBLIC_POSTHOG_HOST=https://us.i.posthog.com   # or https://eu.i.posthog.com
   ```

   Analytics is automatically disabled when the token is empty, so local and
   preview environments stay clean until a token is provided.
3. In PostHog, enable **Session replay** (Project settings → Session replay) and
   **Web vitals / autocapture** if you want those signals — the client is
   already configured to feed them once the visitor consents.

### Vercel environment variables

Add both variables to the Vercel project for **Production** and **Preview**
(Settings → Environment Variables). They are `NEXT_PUBLIC_` values, safe to
expose to the browser:

| Variable | Environments | Example |
| --- | --- | --- |
| `NEXT_PUBLIC_POSTHOG_PROJECT_TOKEN` | Production, Preview | `phc_...` (public token only) |
| `NEXT_PUBLIC_POSTHOG_HOST` | Production, Preview | `https://us.i.posthog.com` |

### Consent behavior

- On first visit to a public page a small notice offers **Accept analytics** or
  **Decline**. PostHog is initialized with `opt_out_capturing_by_default` **and**
  `opt_out_persistence_by_default`, so **no events, cookies, persisted
  identifiers or session recordings are created until Accept**.
- The initial `$pageview` and `outreach_landing_viewed` fire exactly once — the
  moment a new visitor accepts, or on entry for a returning opted-in visitor.
- The decision is remembered in `localStorage`. Declining is respected and the
  notice is not shown again.
- Visitors can change their choice anytime via **Analytics preferences** in the
  footer or on the **Privacy Notice** page, which re-opens the notice.

### Route exclusion

`src/lib/analytics/routes.ts` is the single source of truth for excluded
surfaces. Analytics and session replay never run on `/dashboard/**`,
`/portal/**`, `/login`, `/login/mfa`, `/access-pending`, `/auth/**` or
`/api/**`. The provider is additionally mounted only in the public route
group, so PostHog is never even loaded on those pages.

### Privacy protections

- Session recording masks **every** input type (`maskAllInputs` plus every
  `maskInputOptions` type) and **all page text** (`maskTextSelector: '*'`); the
  consultation and inquiry forms are blocked from recording entirely
  (`blockSelector`).
- Console-log recording and request/response body **and header** capture are
  disabled; captured network request URLs are sanitized
  (`maskCapturedNetworkRequestFn`).
- A `before_send` sanitizer strips unknown query parameters from captured URLs —
  including session-replay page URLs on `$snapshot` meta events — keeping only
  approved UTM fields and the opaque `ref`, and removes any personal data from
  event properties.
- Analytics attribution is **not persisted before consent**. The only value
  written pre-consent is the opaque outreach `ref` (session-scoped), solely so a
  consultation the visitor chooses to submit can be attributed to its outreach
  link in the firm's own record — anonymous, first-party, never sent to PostHog.
- Names, emails, telephone numbers, consultation text, case descriptions and
  uploaded files are **never** sent to PostHog.

### Outreach attribution

Standard UTM parameters and an opaque `ref` token are supported for
individually tracked outreach links. First-touch and current-session values are
persisted (anonymously) and attached to conversion events; the `ref` is also
stored on the consultation record (`consultation_requests.outreach_ref`) via the
`submit_public_consultation` RPC. Example link:

```
https://battletested.vercel.app/?utm_source=messenger&utm_medium=direct&utm_campaign=outreach&utm_content=lead_7KQ2&ref=7KQ2
```

`ref` must be an opaque token (`^[A-Za-z0-9_-]{1,64}$`); a name, email or phone
number is rejected.

### Event dictionary

All events carry safe properties only (page path, CTA location, messaging
channel, form identifier, landing page, anonymous `ref`, and approved UTM
fields). Defined in `src/lib/analytics/events.ts`.

| Event | Fires when | Key properties |
| --- | --- | --- |
| `outreach_landing_viewed` | The outreach landing (home) page mounts | `landing_page` |
| `phone_clicked` | A `tel:` contact CTA is clicked | `cta_location` |
| `message_clicked` | A `mailto:` contact CTA is clicked | `cta_location`, `channel` |
| `consultation_started` | The consultation form is first interacted with | `form_id` |
| `consultation_submitted` | **After the server confirms** a successful submission | `form_id` |
| `consultation_submission_failed` | A consultation submission is rejected/errors | `form_id`, `reason` |
| `booking_clicked` / `booking_completed` | Reserved for future booking flow | `cta_location` / `booking_id` |

### Funnel and dashboard configuration (set up manually in PostHog)

Create a **Funnel** insight with these steps:

1. `outreach_landing_viewed` (or any `$pageview`)
2. `consultation_started` **or** `phone_clicked` **or** `message_clicked`
3. `consultation_submitted` **or** `booking_completed`

Recommended dashboard cards:

- **Visitors by source / campaign** — trend of `$pageview` broken down by
  `utm_source` / `utm_campaign`.
- **Unique outreach references** — unique count of the `ref` property.
- **Consultation conversion rate** — funnel from landing to
  `consultation_submitted`.
- **Phone and message clicks** — trend of `phone_clicked` and `message_clicked`.
- **Form start-to-submit drop-off** — funnel `consultation_started` →
  `consultation_submitted`.
- **Landing and exit pages** — `$pageview` / `$pageleave` breakdown by
  `page_path`.
- **Average engagement time** — from `$pageleave` engagement metrics.
- **Device type** — breakdown by `$device_type`.
- **Session recordings for conversions** — filter replays by the
  `consultation_submitted` event.
