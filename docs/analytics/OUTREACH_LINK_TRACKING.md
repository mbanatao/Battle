# Privacy-safe outreach link tracking

Outreach links use an opaque `ref` plus non-personal UTM campaign slugs. PostHog
must never receive a prospect's name, contact details, notes, legal issue, or a
person-to-ref mapping.

## Generate a link

```bash
node scripts/mint-lead-link.mjs \
  --path /book \
  --source direct-outreach \
  --medium outreach \
  --campaign july-consultations \
  --content hero-a
```

The script prints a URL such as:

```text
https://battletested.vercel.app/book?ref=<opaque>&utm_source=direct-outreach&utm_medium=outreach&utm_campaign=july-consultations&utm_content=hero-a
```

`?lead=<opaque>` remains accepted for old links, but the browser rewrites it to
`ref` before any analytics capture. Never put a name, email address, telephone
number, client number, matter number, or descriptive note in any URL parameter.
The script rejects the old `--name` and `--note` arguments.

## Identity boundary

- PostHog is configured with `person_profiles: 'never'` and the application does
  not call `identify`, `alias`, or person-property methods.
- A `ref` is a campaign/outreach code, not a PostHog person.
- Any person-to-ref mapping belongs only in an approved, access-controlled office
  system. Do not upload that mapping to PostHog or commit it to git.
- Supabase stores the ref on a submitted inquiry or consultation so aggregate
  conversion can be measured without exporting the underlying record.

## Consent behavior

Before analytics consent, UTM values remain in memory only. The opaque ref may be
kept in sessionStorage solely so a deliberate first-party form submission can be
attributed. PostHog, Vercel Analytics, Speed Insights, replay, heatmaps, error
tracking and performance capture remain off until the visitor accepts analytics.

## Reporting

Use aggregate conversion by `utm_source`, `utm_medium`, `utm_campaign`,
`utm_content`, or opaque `ref`. Do not create a dashboard that names or ranks
individual prospects. Small-cell results should not be shared outside authorized
staff when they could indirectly reveal a person.
