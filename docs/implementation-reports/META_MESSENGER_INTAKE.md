# Meta Messenger Intake — Implementation Report

## Status

**Implemented but externally blocked.**

The repository now contains the locally implementable first vertical for making
Facebook Messenger inquiries enter Battle automatically. Production operation
still requires a Meta Developer app, correct Page association, webhook and Page
subscription, production secrets, appropriate Messenger permissions/App Review,
and synthetic production acceptance.

## Delivered

### Database and authorization

Migration: `supabase/migrations/202607230002_meta_messenger_intake.sql`

- firm-scoped provisional Messenger conversations;
- append-only inbound/outbound message ledger;
- private Page-scoped sender identity map;
- private provider-event deduplication register;
- explicit consent states;
- Page/message/event idempotency;
- optimistic conversation row version;
- firm-member RLS for office reads;
- permanent-user restriction;
- direct-write guards;
- service-role-only webhook ingestion RPC;
- service-role-only acknowledgement recording RPC;
- authenticated, role-gated conversion RPC;
- linkage to the existing formal immutable inquiry record;
- named audit events with request correlation.

The conversion RPC refuses to fabricate consent or missing public-inquiry fields.
The sender must explicitly confirm consent and an authorized staff member must
review the required name, email, contact preference, subject and general message.

### Webhook boundary

Route: `src/app/api/integrations/meta/messenger/webhook/route.ts`

- GET verification using a constant-time verification-token comparison;
- raw-body `X-Hub-Signature-256` verification;
- one-megabyte payload limit;
- configured Page allowlist;
- event/message deduplication;
- HMAC-derived sender key for office-visible data;
- raw sender ID confined to the private server-side identity map;
- redacted logs containing only safe error codes and request IDs;
- automatic acknowledgement behind a disabled-by-default kill switch.

### Secretary workflow

Route: `/dashboard/messenger`

- authorized office navigation entry;
- Messenger queue ordered by last activity;
- unread count, consent state and conversion state;
- inbound and approved-system message history;
- honest attachment placeholder with no download or filing claim;
- visible path to Needs Review;
- review-before-save formal inquiry conversion form;
- consent gate preventing conversion before an exact approved confirmation.

### Approved automatic acknowledgement

The static acknowledgement uses the verified firm identity and telephone numbers.
It requests only the information needed for office review, discourages confidential
document transmission, states that contact does not create an attorney-client
relationship, asks for explicit YES/NO consent, and directs urgent concerns to
the office telephone numbers.

It does not give legal advice, accept representation, clear conflicts, quote
fees, promise outcomes or calculate deadlines.

### Tests

- `tests/unit/meta-messenger.test.ts`
  - exact raw-body signature verification;
  - malformed signature denial;
  - constant-time token helper;
  - payload and sender HMAC behavior;
  - Page filtering;
  - echo/malformed event exclusion;
  - exact YES consent recognition;
  - attachment redaction.
- `supabase/tests/database/meta_messenger.test.sql`
  - 26 pgTAP assertions covering schema, service ingestion, duplicate delivery,
    private identity storage, acknowledgement/consent request, direct-write
    denial, consent-gated conversion, exact YES confirmation, formal inquiry
    creation/linkage/audit, cross-firm isolation, non-member isolation and
    undeletable message history.

## Not included in this first vertical

- fetching Messenger attachments into Battle Storage;
- checksum calculation and scanner/quarantine orchestration for those attachments;
- staff-authored reply drafts and approval/send workflow;
- message echoes from Meta Business Suite;
- delivery/read receipt ingestion;
- postbacks and quick-reply UI beyond exact YES/NO text recognition;
- MCP Master tools;
- production Meta credentials, deployment or Page subscription;
- production verification.

These remain separate follow-up verticals and must not be represented as live.

## External operator steps

Follow `docs/integrations/META_MESSENGER_SETUP.md`.

Required evidence before changing status to Production verified:

1. Meta GET webhook verification succeeds.
2. Invalid signatures fail closed.
3. A synthetic public test message creates exactly one Battle conversation.
4. Replayed delivery does not duplicate it.
5. Cross-firm and portal/client identities cannot read it.
6. Approved acknowledgement sends once when explicitly enabled.
7. Conversational text containing “yes” does not record consent.
8. Exact `YES` records consent.
9. Staff review creates one formal inquiry with `messenger-consent-v1`.
10. Token rotation/revocation and the integration kill switch are demonstrated.
