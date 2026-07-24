# Capability Register

Single truthful register of what exists and at what level of verification.
Reconcile this file whenever shipped capability changes. Stale entries are
defects.

## Status vocabulary (use only these)

- **Production verified** — running in production and verified there with
  synthetic identities and RLS active.
- **Locally implemented and tested** — implemented with passing local checks
  (lint, typecheck, unit, build; RLS/pgTAP/e2e where run), not yet verified in
  production.
- **Implemented but externally blocked** — code complete but gated on an
  external action (host provisioning, secret, sign-off) before it is usable.
- **Partially implemented** — some slices exist; named gaps remain.
- **Designed but not implemented** — specified in docs; no working code.
- **Not started.**
- **Superseded** — replaced by a newer approved approach.

> Local implementation is never reported as production verification.

_Last reconciled: 2026-07-24 (feat/secretary-duplicate-detection)._

## Release A — Clean and honest sales presentation

| Capability | Status | Notes |
|---|---|---|
| Verified firm identity as single source of truth (`src/lib/firm/identity.ts`) | Locally implemented and tested | Name, address, landline, mobile, email, four service headings, tel/mailto/directions, structured data. Unit-tested against docs/30. |
| Typed capability registry — pilot vs roadmap mode (`src/lib/pilot/capability-registry.ts`) | Locally implemented and tested | Pilot removes dead/`next_slice` nav for normal users; roadmap mode gated to admin roles + `BATALLA_ROADMAP_MODE=1`. Wired into `DashboardShell` and `RoleHome`. |
| Public website as a real law office (home, services, about, meet-the-team, contact) | Locally implemented and tested | Leads with Call the Office + Request Consultation; publishes verified contact; removes software-project language. Not yet production verified. |
| Team content + portrait approval pipeline (`src/lib/team/team-content.ts`) | Locally implemented and tested | Approval states enforced; **no `approved_public` profile exists** — Meet the Team shows an honest "being prepared" state. |
| Interim typographic wordmark (`BrandMark`) | Locally implemented and tested | Generic scale icon removed. Final approved logo asset set is **Not started** (external: firm must supply approved assets). |
| Production public-form rate-limit secret | Implemented but externally blocked | Server-only fallback deployed; dedicated `PUBLIC_FORM_RATE_LIMIT_SECRET` must be set in Vercel Production. Operator action. |
| Third-party browser analytics containment | Locally implemented and tested | Root-mounted PostHog, Vercel Analytics and Speed Insights, the first-party `/ingest` proxy, named outreach identification and the link-minting script are removed. Production deployment, vendor-side replay/IP settings, sensitive-route data purge and 24-hour zero-event verification remain required. Future public analytics is blocked on OPEN-006 and OPEN-025. |
| Coherent synthetic demo dataset (prospective client → inquiry → adverse party → conflict candidate → Dan recommendation (ready for review) → pending decision → consultation → active portal grant → callback → folder register/checkout/return → tasks) | Partially implemented | `scripts/seed-demo.ts` written and type/lint-clean; idempotent; uses a dedicated demo firm id. **Not yet executed** against a local Supabase stack (no Postgres in this sandbox). Quarantined-document step is a live Scan-and-File action, not fake-seeded, to preserve capture invariants. |
| SEO metadata + approved-facts structured data | Locally implemented and tested | JSON-LD `LegalService` with approved facts only; per-page metadata. |

## Release B — Deep role personalization

| Capability | Status | Notes |
|---|---|---|
| Atty. Batalla actual decision queue | Locally implemented and tested | Executive home now leads with real decision ITEMS (intakes in conflict review awaiting the lawyer's decision): client, references, decision required, preparer + recommendation status, urgency, waiting time, next owner, Open Review + Print Packet. Explainable ordering (urgency, then wait). Pure builder unit-tested; typecheck/lint/build green. Not production verified. |
| Atty. Batalla Print Center + shared packet generation | Partially implemented | Print Center (`/dashboard/print`) + shared `PacketDocument` chrome (office identity from SSOT, confidentiality, record identity, TOC, A4 print CSS with running footer + page numbers, preparer/reviewer/decision-maker block) + **Today's Decision Packet** (`/dashboard/print/today`) landed and wired into the executive nav (pilot-visible). Intake print packet now uses the identity SSOT. Remaining packet types (Complete Matter, Hearing, Monthly Report, etc.) not yet built. Typecheck/lint/build/tests green. |
| Paper-decision reconciliation (decision-maker vs recorder) | Designed but not implemented | |
| Secretary Needs Review ("I'm not sure — send this for checking") | Locally implemented and tested (pgTAP/RLS run in CI) | `needs_review_items` + append-only `needs_review_events`, controlled SECURITY DEFINER RPCs (create/assign/start/resolve/cancel) with GUC write-guards blocking direct writes, firm-scoped RLS + permanent-user guard, idempotent create, optimistic `row_version`, audit events, ordinary-language error mapping. Secretary review-before-save create flow + reviewer queue with resolution workflow; legal questions are lawyer-only; the secretary escalates but cannot self-resolve the office queue. Nav wired for reviewers (Executive/Dan) and the secretary's visible "Send for Checking" (DEC-029). Unit + pgTAP + Playwright written; pgTAP/RLS execute in CI (no local Postgres). Observed usability still required. |
| Facebook Messenger inquiry intake and approved staff replies | Implemented but externally blocked | Signed raw-body webhook verification, Page allowlist, event/message dedupe, private sender identity map, firm-scoped RLS, secretary Messenger queue, approved static acknowledgement behind a kill switch, exact YES/NO consent, and controlled conversion to the immutable inquiry workflow are implemented. Staff replies now use draft → lawyer approval/return → approved-only send, separate author/approver attribution, service-only recipient resolution, Meta-provider completion before `sent`, failure state, audit and cross-firm controls. Coverage: unit tests + 26 inbound/conversion pgTAP assertions + 27 reply-lifecycle pgTAP assertions. External: Meta app/Page subscription, permission/App Review, production secrets, deployment and synthetic acceptance. Attachment fetch/quarantine, echoes and delivery/read receipts remain follow-ups. See `docs/implementation-reports/META_MESSENGER_INTAKE.md`. |
| Secretary review-before-save + safe drafts (in-workflow) | Partially implemented | Reusable safe-draft engine (`src/lib/secretary/safe-draft.ts`: autosave + recovery, pure helpers unit-tested) and write→please-check→save review-before-save are implemented on the **Calls** workflow, with an embedded "send it for checking" escalation link. Unit tests + Playwright draft-recovery/review journey. Embedding the same pattern into New Client, Schedule and Scan is the remaining work. |
| Secretary controlled staff/callback-owner selectors | Partially implemented | The Calls form's free-text "Callback for" is now a controlled selector of authorized active office staff (names resolved from accepted invitations — presentation only, never authorization) with an "other / not listed — send it for checking" safe path into Needs Review. Reusable `src/lib/secretary/office-staff.ts` (pure `buildStaffOptions` unit-tested). Extending selectors to other secretary owner fields remains. |
| Secretary duplicate-contact protection | Locally implemented and tested (pgTAP/RLS run in CI) | Before creating a new person on an intake, the secretary sees existing firm contacts that look like the same person (same phone, same email, same/similar name) via the controlled, firm-scoped `search_contact_duplicates` SECURITY DEFINER RPC (auth + not-anonymous + `has_firm_role` office set; execute revoked from anon/service_role). She either reuses the existing record or deliberately confirms "add as a new person"; the check failing surfaces an ordinary-language message instead of silently creating a duplicate. pgTAP proves phone/email/exact/similar matching, empty-query guard, cross-firm isolation, and anon/non-member/out-of-set denial; `contact-duplicate.ts` helpers unit-tested; Playwright duplicate-warning journey (E2E-gated). Cross-workflow rollout (calls, scan) remains. |
| Secretary Print Station | Designed but not implemented | |
| Dan My Recommendations / Relationships & Referrals / Knowledge / Print My Packet | Designed but not implemented | Recommendation lifecycle exists at the DB; Dan's Desk surfaces do not. |

## Release C — Real paper-first office pilot

| Capability | Status | Notes |
|---|---|---|
| Printable Matter Cover Sheet + matter workspace redesign | Designed but not implemented | Matter list/chronology/notes exist. |
| Complete packet generation + daily reconciliation | Designed but not implemented | |
| Physical-folder exception workflows | Partially implemented | Registered/relocated/checked-out/returned/missing/found/archived transitions exist; extended exception set pending. |
| Older-mutation convergence (concurrency, correlation, ordinary-language errors) | Partially implemented | Newer modules use controlled RPC patterns; some older mutations use direct insert/alerts. |
| Private ClamAV scanner | Implemented but externally blocked | Worker code + attested image exist; **no persistent private host provisioned**; uploads remain quarantined. |
| Individual credentials + MFA enforcement | Partially implemented | Enrollment, AAL2 gates, suspension/restoration, session sign-out exist; org-wide enforcement + recovery drill pending. |
| Observed human usability sessions | Not started | External: requires real staff sessions. |

## Release D — Real-client readiness

| Capability | Status | Notes |
|---|---|---|
| Backup/restore drill, monitoring, incident/offboarding/continuity procedures | Not started | Runbook foundations exist in `docs/17_OPERATIONS_RUNBOOK.md`. |
| Production negative-authorization / route tests | Partially implemented | pgTAP RLS + role journeys exist; dedicated negative-route suite pending. |
| Security review + penetration test | Not started | External. |
| Approved launch content + authorized sign-off | Not started | External. |

## Foundation (already deployed)

| Capability | Status |
|---|---|
| Next.js public + protected shells, Supabase SSR auth, PostgreSQL, RLS, private Storage | Production verified |
| Firm tenancy, membership roles, presentation-only workspace profiles | Production verified |
| Office invitations, MFA enrollment, password rotation, suspension/restoration, session sign-out | Production verified (enrollment/enforcement for all real users pending) |
| Public inquiry → intake → conflict review → recommendation → lawyer decision → consultation clearance | Production verified (synthetic identities) |
| Physical-folder custody + authenticated QR covers + print slip | Production verified (synthetic identities) |
| Secretary Scan and File capture (quarantine) | Locally implemented and tested; download blocked pending scanner host |
| Secretary call/callback log | Production verified (synthetic identities) |
| Client portal one-matter grants, isolation, messaging | Production verified (synthetic identities) |
| CI: lint, unit, strict types, build, pgTAP/RLS, scanner build, Playwright | Production verified |

## Branding assets — external dependency

Approved final logo assets (horizontal logo, compact mark, monochrome,
black/gold, ivory, print-safe, favicon, email header, folder cover) are **Not
started / external**: the firm must supply approved artwork. Until then the
interim typographic wordmark is used and labeled as interim in code.
