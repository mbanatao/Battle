# Outreach analytics — suspended

**Status:** Disabled pending formal approval of `OPEN-006` and `OPEN-025`.

The previous implementation identified individual prospects from unique links,
persisted that identity in PostHog, enabled autocapture, and mounted analytics
in the root application layout. That architecture could capture authenticated
office and portal route activity and was not supported by an approved privacy
notice or third-party analytics policy.

Containment removes:

- PostHog, Vercel Analytics, and Speed Insights from the root route tree;
- the first-party `/ingest` proxy;
- named prospect identification and persistent outreach tokens;
- the outreach-link minting script.

Do not restore browser analytics, session replay, named-person tracking,
autocapture, heatmaps, or outreach attribution from this historical design.

Any future analytics implementation requires a separately reviewed change that:

1. is mounted only in the public route group;
2. defaults to no capture or persistence before explicit consent;
3. never receives legal intake content, authenticated routes, portal routes,
   names, contact details, raw record IDs, or privileged information;
4. explicitly disables session recording unless separately approved;
5. strips query strings and disables GeoIP enrichment;
6. documents processors, purpose, retention, transfer, withdrawal, and deletion;
7. includes automated negative tests proving sensitive routes make no analytics
   requests;
8. receives firm and privacy/legal approval under `OPEN-006` and `OPEN-025`.
