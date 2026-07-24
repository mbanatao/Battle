# Meta Messenger Intake and Staff Replies — Implementation Report

## Status

**Implemented but externally blocked.**

The repository contains the locally implementable Messenger vertical for inbound
inquiries, consent-gated inquiry conversion, and lawyer-approved staff replies.
Production operation still requires a Meta Developer app, correct Page
association, webhook/Page subscription, production secrets, appropriate
Messenger permissions/App Review, and synthetic production acceptance.

## Delivered

### Database and authorization

Migrations:

- `supabase/migrations/202607230002_meta_messenger_intake.sql`
- `supabase/migrations/202607230003_meta_messenger_hardening.sql`
- `supabase/migrations/202607230004_meta_messenger_policy_correction.sql`
- `supabase/migrations/202607230005_meta_messenger_staff_replies.sql`

Inbound/conversion foundation:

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
- service-role-only webhook ingestion and acknowledgement recording;
- authenticated, role-gated conversion into the existing immutable inquiry;
- named audit events with request correlation.

Staff replies:

- separate reply-draft register with immutable lifecycle history through audit;
- `draft → pending_approval → returned/approved → sending → sent/failed` states;
- retry-safe draft creation and optimistic row-version enforcement;
- author-only editing and submission;
- lawyer-only approval/return;
- separate attribution for author and approving lawyer;
- non-lawyer self-approval denial;
- approved-only send claim;
- private service-only recipient resolution;
- provider-accepted completion before Battle marks a reply sent;
- failure state when Meta rejects delivery;
- cancellation before sending;
- firm isolation and direct-write denial.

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

### Secretary and office workflow

Route: `/dashboard/messenger`

- authorized office navigation entry;
- Messenger queue ordered by last activity;
- unread count, consent state and conversion state;
- inbound and approved outbound message history;
- honest attachment placeholder with no download or filing claim;
- visible path to Needs Review;
- review-before-save formal inquiry conversion form;
- consent gate preventing conversion before exact confirmation;
- guided `write → please check → save draft` reply creation;
- draft editing and submit-for-approval actions;
- lawyer approve or return-for-changes controls;
- approved reply send action;
- failure wording that does not falsely claim delivery;
- warning against legal advice, representation promises and confidential document requests.

### Outbound delivery boundary

Server module: `src/lib/integrations/meta/messenger-server.ts`

- static acknowledgement and staff replies share one validated Send API client;
- `META_AUTO_ACK_ENABLED` and `META_STAFF_REPLY_ENABLED` are independent kill switches;
- Page token and Graph API version remain server-only;
- recipient ID is resolved only by a service-role RPC after an authenticated,
  approved send claim;
- server verifies the reply belongs to the current firm and configured Page;
- Meta provider message ID is required before the outbound ledger is completed;
- a post-send database failure leaves the reply in `sending` and instructs staff
  not to resend blindly.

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
- `supabase/tests/database/meta_messenger_replies.test.sql`
  - 27 pgTAP assertions covering draft creation/idempotency, direct-write denial,
    author revision/submission, secretary approval denial, lawyer return and
    approval, approved-only send claim, service-only recipient resolution,
    provider completion, separate author/approver attribution, audit coverage,
    cross-firm/non-member isolation and undeletable approval history.

## Not included yet

- fetching Messenger attachments into Battle Storage;
- checksum calculation and scanner/quarantine orchestration for those attachments;
- message echoes from Meta Business Suite;
- delivery/read receipt ingestion;
- postbacks and quick-reply UI beyond exact YES/NO text recognition;
- automatic legal-response generation;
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
10. Secretary draft cannot be sent or self-approved.
11. Lawyer return/correction/resubmission/approval is attributed correctly.
12. `META_STAFF_REPLY_ENABLED=0` fails closed without changing an approved reply to sent.
13. An enabled synthetic approved reply produces exactly one Meta message and one Battle outbound ledger row.
14. Token revocation produces a failed reply, not a false sent state.
15. Token rotation/recovery and all integration kill switches are demonstrated.
