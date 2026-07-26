# Analytics Containment

## Status

Locally implemented and tested. Production deployment and vendor-side
remediation remain release gates.

## Objective

Stop third-party browser analytics from loading on authenticated office,
portal, and login routes while the firm has no approved analytics processor,
consent, retention, transfer, or session-replay policy.

## Root cause

The root Next.js layout mounted PostHog, Vercel Analytics, and Vercel Speed
Insights across every route family. PostHog also used a first-party `/ingest`
proxy, named outreach-link identities, persistent person properties,
autocapture, pageleave capture, and query-string pageviews.

## Implemented containment

- Root layout renders application children without analytics providers.
- PostHog, Vercel Analytics, and Speed Insights are absent from every sensitive
  layout.
- The `/ingest` reverse proxy is removed so previously loaded clients cannot
  continue sending through the Battle origin after deployment.
- The legacy PostHog provider and named outreach-link generator are removed.
- PostHog environment-variable instructions are removed.
- The historical outreach design is marked suspended.
- `OPEN-025` records the missing firm/privacy decision.
- A unit regression guard prevents browser analytics from returning to root or
  sensitive route layouts.

## Explicit exclusions

- No replacement public analytics implementation.
- No consent interface.
- No analytics database schema.
- No vendor-side setting or data mutation.
- No claim that historical events have been purged.

## Verification

Applicable local gates:

```text
npm run lint
npm run test:unit
npm run scanner:build
npm run build
npm run typecheck
```

CI must additionally run the repository database/RLS and public/authenticated
Playwright suites.

## Production acceptance

1. Remove the production PostHog browser token and ingestion-host variables.
2. Deploy the exact reviewed commit.
3. Disable Session Replay and client-IP retention in PostHog.
4. Purge events whose path is `/login`, `/dashboard/**`, or `/portal/**`, subject
   to privacy/legal approval and evidence-preservation requirements.
5. Verify for at least 24 hours that no new PostHog events arrive from those
   route families.
6. Confirm no `/ingest/**`, Vercel Analytics, or Speed Insights requests occur
   during synthetic authenticated and portal journeys.

## Rollback

The code commit is mechanically revertible, but restoring browser analytics is
not an authorized operational rollback. Analytics may return only through a
separately reviewed public-only implementation after `OPEN-006` and `OPEN-025`
are approved.
