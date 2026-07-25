# Outreach link tracking (per-person analytics)

Goal: for outreach, give each prospect a **unique link** so that when they visit,
PostHog knows exactly which person it is and stitches their whole visit together.
You then sort prospects by engagement to see who is most interested.

Identity comes from the **link you assigned**, not from scraping the intake form.
The substance of anyone's legal problem is never sent to PostHog.

## How it works

1. `scripts/mint-lead-link.mjs` generates a link with a random `?lead=<token>`.
2. When the prospect opens it, `src/components/analytics/PostHogProvider.tsx`:
   - calls `posthog.identify('lead_<token>', { lead_token })`,
   - registers `lead_token` as a super property (stays on every later event, even
     after the token leaves the URL),
   - fires `outreach_landing_viewed` once per session (this drives the
     `campaign_visitor` custom tag).
3. Every pageview, click (autocapture) and session replay for that browser is now
   attributed to that person — including their earlier anonymous browsing on the
   same browser.

## Setup (one time)

1. Set `NEXT_PUBLIC_POSTHOG_KEY` (the **public** project token, `phc_…`) in the
   deployment env. Leaving it blank disables all tracking.
2. Deploy. Ingestion is reverse-proxied through `/ingest` (see `next.config.ts`).

## Minting a link per prospect

```bash
# Named prospect (name is stored in PostHog, not in git):
node scripts/mint-lead-link.mjs --name "Juan Dela Cruz"

# With a note and a specific landing page:
node scripts/mint-lead-link.mjs --name "Maria Santos" --note "referral: Atty. Cruz" --path /book

# Anonymous token only:
node scripts/mint-lead-link.mjs
```

`--name` pre-sets the person's name in PostHog via the public capture endpoint, so
they appear named immediately. Prospect names are **never** committed to this repo.

## Seeing who is most interested

In PostHog → Persons, or a Trends/SQL insight grouped by person, sort by event count
/ session count / pageviews. High-engagement `lead_*` people are your hottest
prospects. Their `custom_tags` (which you configured) further classify intent.

## Privacy / compliance (read this)

Assigning a persistent identifier to a named person and recording their behavior is
personal-data processing. Because this is a law office serving Philippine clients:

- Disclose this tracking in `/privacy` (cookies + analytics + session replay +
  outreach identifiers) and obtain consent as required by the PH Data Privacy Act
  (and GDPR for any EU visitors).
- Session replay input masking is left **on** in the provider — keep it on so intake
  free-text (someone's legal problem) is not captured. Do not disable it.
- Do not push intake free-text / privileged content into PostHog.
- The public `phc_` token is safe to expose (it ships to browsers). A **personal**
  API key (`phx_…`) is not — never put one in client code or this repo.
