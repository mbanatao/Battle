# Supabase + PostHog analytics architecture

Status: implementation baseline. The public privacy notice and final retention
periods still require firm approval before launch.

## System boundaries

| System | Role | Permitted data | Prohibited data |
| --- | --- | --- | --- |
| Supabase `public` | Legal/business source of truth | Intake, consultation, workflow, consent and attribution | Public/anonymous reads of office records |
| Supabase `analytics` | De-identified reporting boundary | Funnel stage, safe UTM/ref, path, timestamps, one-way source hash | Names, email, phone, narratives, notes, documents, raw record IDs |
| PostHog browser SDK | Consented public-site behavior and diagnostics | Page paths, safe campaign codes, CTA/form state, replay with all text/inputs masked, web vitals, errors | Form values, authenticated routes, named persons, raw query strings, console/network bodies or headers |
| PostHog warehouse | Aggregate business-outcome analysis | Only `analytics.marketing_funnel_events` | Direct access to `public.inquiries`, `public.consultation_requests`, matters, clients, documents or audit logs |

Supabase is authoritative for accepted submissions and workflow outcomes. Browser
`*_submitted` events describe the visitor experience; database mirror rows prove
that an accepted first-party record exists. Do not treat browser events as legal
or operational records.

## Consent and identity rules

- Marketing analytics consent is separate from mandatory form-processing consent.
- Nothing is captured or persisted by analytics until explicit acceptance.
- PostHog runs only in the public route-group layout.
- PostHog person processing is disabled (`person_profiles: 'never'`).
- Legacy named outreach identities are purged from the browser on first load of
  the anonymous privacy model.
- Every event passes through route, URL, key and value sanitizers and carries
  `$geoip_disable: true`.
- The PostHog project should also enable **Discard IP data** as defense in depth.

## Browser event contract

| Event | Meaning | Safe properties |
| --- | --- | --- |
| `$pageview` | Consented public navigation | sanitized current URL, path, landing page, safe UTM/ref |
| `outreach_landing_viewed` | Entry included a valid opaque ref | path, landing page, safe UTM/ref |
| `lead_cta_clicked` | High-intent CTA selected | location, destination category |
| `phone_clicked` | `tel:` CTA selected | location only |
| `message_clicked` | `mailto:` CTA selected | location and `email` channel label, never the address |
| `inquiry_started` | First interaction with inquiry form | fixed form ID |
| `inquiry_submitted` | Server accepted inquiry | fixed form ID |
| `inquiry_submission_failed` | Inquiry attempt failed | fixed form ID, bounded reason code |
| `consultation_started` | First interaction with consultation form | fixed form ID |
| `consultation_submitted` | Server accepted consultation | fixed form ID |
| `consultation_submission_failed` | Consultation attempt failed | fixed form ID, bounded reason code |
| `$exception`, web-vitals, replay, heatmap, rage/dead clicks | Diagnostics | SDK metadata after sanitizer; form surfaces excluded |

## Database mirror

`analytics.marketing_funnel_events` is populated only by database triggers and
only when `analytics_opt_in = true` on the source submission. Status changes are
mirrored so PostHog can measure submitted → reviewed/confirmed → accepted or
completed without receiving source records.

The mirror trigger is fail-open for office workflows: an analytics error raises a
generic warning but never blocks intake or a staff status change. RLS is enabled;
`anon` and `authenticated` have no access. The migration provisions
`posthog_warehouse_reader` as a NOLOGIN, non-inheriting role with SELECT access
only to this reporting table through an explicit RLS policy. Provision its login
credential out of band when connecting PostHog; never commit or expose that
credential to the browser.

Start with scheduled incremental warehouse sync. Do not enable Supabase CDC for
this integration until volume justifies it and a separate security review approves
replication scope, slot lifecycle, recovery and deletion propagation.

## KPI framework

Primary outcomes:

- Consented accepted submissions: inquiry + consultation database mirror events.
- Landing-to-submission conversion rate.
- High-intent CTA-to-submission conversion rate.
- Submitted-to-accepted/confirmed/completed rate from database status events.

Drivers:

- Form start-to-submit rate by form.
- Source, medium, campaign, content and opaque-ref conversion.
- Landing page and CTA-location performance.
- New versus returning anonymous sessions.

Guardrails:

- Form failure and rate-limit rate.
- JavaScript exceptions.
- Rage clicks, dead clicks and dead swipes outside protected forms.
- Core Web Vitals and network timing.
- Bot/test/preview traffic excluded from business reporting.

All production insights should filter to `battletested.vercel.app`, exclude
`$virt_is_bot = true`, exclude PostHog/MCP traffic, and use the existing internal
or test-user exclusion where applicable.

## PostHog configuration checklist

1. Browser token is the public `phc_` project token; ingestion uses `/ingest`.
2. Project setting **Discard IP data** is enabled.
3. Session replay remains enabled, with client-side all-text/all-input masking,
   canvas off, console off, network bodies/headers off and forms blocked.
4. Create actions for lead CTA, inquiry submitted and consultation submitted.
5. Create a single production acquisition/funnel/quality dashboard using the KPI
   framework above.
6. Connect only `analytics.marketing_funnel_events` as a Supabase/Postgres warehouse
   source through a dedicated read-only role and session-pooler connection.
7. Set replay/team context from this document; never list real clients or matters.
8. Review retention, access, privacy-notice wording and deletion handling with the
   firm before launch.

## Verification

- Unit tests cover URL/PII sanitization, consent and typed event payloads.
- Database tests cover RPC backward compatibility, consent filtering, RLS,
  de-identification, immutable attribution and trigger behavior.
- Preview verification must confirm zero `/ingest` calls before consent, no
  PostHog traffic on auth/dashboard/portal routes, and masked form replay.
- A synthetic consented submission must produce one browser conversion and one
  de-identified database mirror row; use synthetic data only.
