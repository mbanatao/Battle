# Vercel Pro Release Controls

## Status

Implemented on `feat/vercel-pro-release-controls` from merged Android safe-area release `ebe2cd67113510ec4fed0f9897d0033f819e4b95`.

This report does not claim that every Vercel dashboard-only setting is enabled. It records the code-backed controls delivered here, the live connected audit performed on 2026-07-27 Asia/Manila, and the remaining platform configuration evidence.

## Outcome

Use the Battle project's Vercel Pro capabilities to improve release safety, preview security, runtime diagnosis and rollback readiness without restoring browser analytics on login, dashboard, portal or legal-data routes.

## Live connected audit

- Vercel team: `team_3yw1CN59ce4pj5SwyQGCAqN3` (`mbanatao`)
- Vercel project: `prj_srGBwStSqKqpuTYDPHfQlLXela7P` (`battle`)
- Framework: Next.js
- Production domain: `battletested.vercel.app`
- PR #70 production deployment: `dpl_7RpMX3HWe8YYBnQLD5ABKHoLSYk4`
- Production commit: `ebe2cd67113510ec4fed0f9897d0033f819e4b95`
- Deployment state: `READY`
- Rollback candidate: yes
- Runtime error clusters in the prior seven days: none returned by the connected Vercel audit
- Production warning, error or fatal logs in the prior 24 hours: none returned
- Unresolved Vercel toolbar threads: none returned

The Vercel project metadata reports Node `24.x`, while `package.json` requires Node `22.x`. Vercel documents that `engines.node` overrides the project selection, so builds remain repository-controlled; the dashboard value should still be aligned to remove operational ambiguity.

## Delivered repository controls

### Trusted deployment-status verification

A GitHub Actions workflow runs after every successful deployment status and checks the Vercel URL with a verifier checked out from the trusted default branch. Pull-request code cannot replace the verifier that evaluates its own preview.

The verifier requires:

- HTTPS;
- a canonical Battle domain or Battle-owned Vercel deployment hostname;
- successful HTML responses for `/`, `/login` and `/portal/login`;
- redirects that remain on an approved Battle host;
- absence of PostHog, Vercel Web Analytics and Vercel Speed Insights browser markers on the two sensitive login surfaces.

The verifier prints only path, status, duration, final host, deployment SHA and environment. It never prints response bodies, credentials, bypass values, legal information or user data.

### Protected preview automation

When preview protection is enabled, the workflow supports `VERCEL_AUTOMATION_BYPASS_SECRET` through the `x-vercel-protection-bypass` request header. The secret is never placed in a query string or log output.

If protection returns HTTP 401 or 403 and the GitHub secret is absent, the workflow fails with an ordinary configuration message instead of silently skipping verification.

### Policy self-tests

The main CI quality job runs verifier self-tests on the exact pull-request head. These prove the accepted host patterns, HTTPS requirement, malicious suffix rejection and sensitive analytics-marker detection before the workflow can reach `main`.

## Privacy boundary

Vercel Pro is used here for deployment safety and server-side operational visibility. This slice does **not** mount `@vercel/analytics`, `@vercel/speed-insights` or PostHog in the root application tree.

PR #64 intentionally contained those browser integrations because root mounting could disclose route activity from authenticated, login and portal surfaces. Reintroducing public-site analytics requires the separate privacy and consent reconciliation in issue #63 and must retain structural isolation from sensitive routes.

## Pro controls that require platform evidence

The following settings are valuable but are not claimed as enabled by this repository change:

1. Enable Vercel Authentication for all preview deployments.
2. Generate a Protection Bypass for Automation and store it as the GitHub Actions secret `VERCEL_AUTOMATION_BYPASS_SECRET`.
3. Enable Git fork protection for previews.
4. Enable deployment skew protection with a reviewed retention window.
5. Align the Vercel dashboard Node selection to `22.x` so it matches `package.json` and GitHub CI.
6. Configure spend notifications and a deliberate monthly budget threshold.
7. Review Firewall rules and retain Attack Mode as an incident action rather than a permanent visitor challenge.
8. Evaluate rolling releases only after every production migration is backward-compatible with both the old and new application versions.
9. Add an external log drain only after a retention, access, redaction and processor review; Pro availability alone is not authorization to export legal-system telemetry.

## Release operating procedure

For each Battle production release:

1. Require exact-head GitHub CI, RLS, authenticated Playwright and applicable Android checks.
2. Require a healthy Vercel preview and deployment-status verification.
3. Merge only the reviewed exact SHA.
4. Confirm the production deployment is `READY` and tied to the merge commit.
5. Query Vercel runtime error clusters and warning/error/fatal logs after deployment.
6. Preserve the prior healthy deployment as the rollback target.
7. Roll back immediately if authorization, protected-route, document-gate or repeated runtime errors appear.

## Rollback

Revert this repository slice to remove the deployment-status workflow and verifier. Disabling or rotating preview-protection bypass values is a separate Vercel/GitHub secret operation. Existing Battle production, Supabase authorization and Android functionality remain otherwise unchanged.
