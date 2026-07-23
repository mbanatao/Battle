# Meta Messenger Integration

## Status

The Battle code path is implemented for signed webhook ingestion, deduplication,
provisional Messenger conversations, explicit consent, a secretary review queue,
controlled conversion into the existing formal inquiry workflow, and a
staff-reply lifecycle with lawyer approval before delivery.

It is **not production-operational** until a Meta Developer app, Page subscription,
permissions, production secrets and acceptance tests are completed. Attachment
capture into Battle's quarantine pipeline, message echoes, delivery receipts and
read receipts remain future slices.

Battle remains the system of record. MCP Master must later call narrow,
authenticated Battle APIs; it must not receive Meta tokens or direct database
access.

## Data flow

```text
Facebook Messenger
  -> Meta webhook (signed raw body)
  -> /api/integrations/meta/messenger/webhook
  -> service-role-only ingestion RPC
  -> provisional Messenger conversation and append-only message ledger
  -> Secretary Quick Desk / Messenger
  -> explicit YES consent + staff review
  -> formal immutable Battle inquiry
  -> normal conflict, consultation and matter workflow

Office reply
  -> secretary/paralegal/lawyer writes a draft
  -> author reviews and submits it
  -> lawyer approves or returns it with instructions
  -> authorized staff clicks Send approved reply
  -> trusted server path resolves the private Page-scoped recipient
  -> Meta Send API accepts the text
  -> Battle records the outbound message, author and approving lawyer
```

No missing name, email, phone, message or consent is fabricated. A Messenger
conversation remains provisional until the sender explicitly confirms consent
and an authorized office user checks the required inquiry fields.

## Required environment variables

All values are server-only. Never prefix them with `NEXT_PUBLIC_`.

```bash
META_MESSENGER_ENABLED=1
META_APP_SECRET=replace_with_meta_app_secret
META_PAGE_ID=replace_with_page_id
META_PAGE_ACCESS_TOKEN=replace_with_page_access_token
META_WEBHOOK_VERIFY_TOKEN=replace_with_a_random_32_character_token
META_MESSENGER_IDENTITY_SECRET=replace_with_a_random_32_character_hmac_secret
META_MESSENGER_FIRM_SLUG=batalla-associates
META_GRAPH_API_VERSION=vXX.X
META_AUTO_ACK_ENABLED=0
META_STAFF_REPLY_ENABLED=0
```

Keep both outbound switches at `0` during initial webhook acceptance.

- Enable `META_AUTO_ACK_ENABLED=1` only after the approved acknowledgement has
  been reviewed, Send API permission is active, and the synthetic
  send/record/retry test succeeds.
- Enable `META_STAFF_REPLY_ENABLED=1` only after the lawyer-approval workflow,
  recipient/Page matching and send-completion tests pass in the deployed
  environment.

The two switches are independent. Staff replies may remain disabled while the
static acknowledgement is enabled, or vice versa.

## Meta Developer setup

1. Create or select the firm's Meta Developer app.
2. Add the Messenger product.
3. Associate the correct Batalla & Associates Facebook Page.
4. Set the callback URL to:

   ```text
   https://YOUR_DEPLOYMENT/api/integrations/meta/messenger/webhook
   ```

5. Use the exact value stored in `META_WEBHOOK_VERIFY_TOKEN` as the verification token.
6. Subscribe the Page to `messages` for the first acceptance slice.
7. Request only the permissions actually required. Page message sending requires
   the appropriate Messenger permission and Page access token.
8. Keep the app in development/test mode until all synthetic tests pass.
9. Complete Meta App Review/Advanced Access before expecting messages from the
   general public.

Later subscriptions such as message echoes, delivery receipts and read receipts
must be added only when their Battle handlers and tests exist.

## Automatic acknowledgement

The acknowledgement is static and approved-facts-only. It:

- identifies the office;
- asks for name, email, callback number and a brief general description;
- discourages confidential document transmission;
- states that Messenger contact does not create an attorney-client relationship;
- asks for an exact YES or NO consent response;
- gives the approved urgent-contact telephone numbers.

It never gives legal advice, accepts a client, clears a conflict, quotes fees,
promises an outcome or calculates a deadline.

## Staff replies

The Messenger queue contains a guided reply panel. The lifecycle is:

1. **Draft** — the author writes an administrative response and checks it before saving.
2. **Pending approval** — only the author may submit the draft.
3. **Returned** — a lawyer records what must be changed; the author edits and resubmits.
4. **Approved** — a lawyer approval is attributed separately from authorship.
5. **Sending** — Battle locks the approved version to one request ID.
6. **Sent** — only after Meta returns a provider message ID does Battle append the outbound message.
7. **Failed** — a rejected send returns to a reviewable state; it is never falsely marked sent.

Secretaries and paralegals cannot approve their own drafts. A lawyer-authored
draft may be approved by an authorized lawyer. Any authorized office staff may
click Send after approval; the actual delivery still runs through the trusted
server integration path.

The raw Page-scoped recipient ID is never returned to the browser. It is
resolved only after the authenticated user has claimed an approved reply and the
server verifies that the reply belongs to the configured firm and Page.

Staff replies must not:

- promise that the firm has accepted the person as a client;
- give legal advice through Messenger;
- clear conflicts;
- promise outcomes, deadlines or fees;
- request confidential documents;
- disclose matter information to an unverified Messenger account.

## Acceptance sequence

Use synthetic identities only.

1. Deploy with `META_MESSENGER_ENABLED=1`, `META_AUTO_ACK_ENABLED=0` and `META_STAFF_REPLY_ENABLED=0`.
2. Complete Meta GET verification.
3. Send one synthetic Page message from an allowed test account.
4. Confirm one conversation and one inbound message appear in Battle.
5. Replay the same webhook payload and confirm no duplicate message appears.
6. Send a malformed signature and confirm HTTP 401.
7. Send an event for another Page ID and confirm it is ignored.
8. Confirm a user from another firm and a portal/client identity cannot read the queue.
9. Enable the automatic acknowledgement only after Send API permission and token checks pass.
10. Confirm the acknowledgement is sent once and consent becomes `requested`.
11. Reply with conversational text containing “yes” and confirm it does not record consent.
12. Reply exactly `YES` and confirm consent becomes `confirmed`.
13. Review and convert the conversation into a formal inquiry.
14. Confirm the formal inquiry has consent version `messenger-consent-v1` and an audit event.
15. Create a reply draft as the secretary and confirm it is not sent.
16. Submit it and confirm the secretary cannot approve it.
17. Return it as a lawyer, correct it as the author, resubmit and approve it.
18. Keep `META_STAFF_REPLY_ENABLED=0`; confirm Send fails closed and the reply remains approved.
19. Enable `META_STAFF_REPLY_ENABLED=1` and send the approved synthetic reply.
20. Confirm Meta returns one message ID and Battle records one outbound message with separate author and approving lawyer.
21. Retry the same completion request and confirm no duplicate outbound message appears.
22. Revoke the Page token; confirm a new approved send becomes `failed`, not `sent`, and no credential appears in logs.
23. Rotate/reissue the token, repeat the approval/send path and confirm recovery.

## Privacy and retention

- Raw Page-scoped sender identifiers live only in the private identity map.
- Public office tables use a keyed HMAC value for the sender relationship.
- Tokens, sender IDs and message content must not appear in ordinary logs.
- Message content and reply drafts are visible only to authenticated firm members through RLS.
- Reply authorship and lawyer approval are stored separately and remain auditable.
- Do not retain information longer than the firm's approved retention policy.
- Do not ask people to send confidential documents through Messenger.

## Attachments

The current slice records only that an attachment was received. It deliberately
does not fetch, expose or file the attachment. A later vertical must stream the
provider object directly into Battle's private quarantine path, calculate its
checksum and keep download blocked until the exact object is verified clean by
the private scanner.

## Incident and kill switches

- Set `META_STAFF_REPLY_ENABLED=0` and redeploy to stop staff-authored outbound sends while continuing inbound intake.
- Set `META_AUTO_ACK_ENABLED=0` to stop the automatic acknowledgement.
- Set `META_MESSENGER_ENABLED=0` to disable webhook verification and event ingestion entirely.

If a token or app secret is suspected compromised:

1. disable all three integration switches;
2. revoke/rotate the affected Meta credential;
3. rotate `META_MESSENGER_IDENTITY_SECRET` only with a planned identity migration;
4. inspect redacted audit events and request IDs;
5. repeat the full synthetic acceptance sequence before re-enabling.

A reply stuck in `sending` means Meta may have accepted it while Battle failed to
finish recording it. Do not resend blindly. Reconcile the provider message ID
and audit/request ID first.

## MCP boundary

A future Meta/Battle MCP should expose controlled operations such as queue list,
authorized conversation read and reply-draft creation. It must call Battle's
authenticated internal API. It must not:

- connect directly to Supabase tables;
- receive `SUPABASE_SECRET_KEY` or a Meta Page access token;
- bypass Battle RLS or audit controls;
- approve or send a reply without the same Battle role and lifecycle checks;
- automatically send legal advice or confidential matter responses.
