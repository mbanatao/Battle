begin;

select plan(26);

select has_table('public', 'meta_messenger_conversations', 'Messenger conversation register exists');
select has_table('public', 'meta_messenger_messages', 'Messenger message ledger exists');
select has_table('private', 'meta_messenger_identities', 'raw Page-scoped identities stay private');
select has_table('private', 'meta_messenger_events', 'webhook event deduplication register exists');
select has_function(
  'public',
  'ingest_meta_messenger_message',
  array[
    'text','text','text','text','text','text','text','meta_messenger_message_type',
    'text','timestamp with time zone','text','uuid','text'
  ],
  'service ingestion function exists'
);
select has_function(
  'public',
  'convert_meta_messenger_conversation_to_inquiry',
  array['uuid','text','text','text','text','text','text','uuid','uuid'],
  'controlled conversion function exists'
);

insert into public.firms (id, name, slug) values
  ('30000000-0000-0000-0000-0000000000a0', 'Messenger Firm A', 'messenger-firm-a'),
  ('30000000-0000-0000-0000-0000000000b0', 'Messenger Firm B', 'messenger-firm-b');

insert into auth.users (id, email) values
  ('30000000-0000-0000-0000-0000000000a1', 'secretary.messenger.a@test.com'),
  ('30000000-0000-0000-0000-0000000000b1', 'partner.messenger.b@test.com'),
  ('30000000-0000-0000-0000-0000000000c1', 'outsider.messenger@test.com');

insert into public.firm_memberships (firm_id, user_id, role, status) values
  ('30000000-0000-0000-0000-0000000000a0', '30000000-0000-0000-0000-0000000000a1', 'legal_secretary', 'active'),
  ('30000000-0000-0000-0000-0000000000b0', '30000000-0000-0000-0000-0000000000b1', 'managing_partner', 'active');

create or replace function pg_temp.act_as(p_role text, p_user uuid default null, p_anon boolean default false)
returns void language plpgsql as $$
begin
  perform set_config('role', p_role, true);
  perform set_config(
    'request.jwt.claims',
    case
      when p_user is null then '{}'
      else json_build_object('sub', p_user::text, 'is_anonymous', p_anon)::text
    end,
    true
  );
end;
$$;

select pg_temp.act_as('service_role');

select lives_ok(
  $$ select public.ingest_meta_messenger_message(
       'messenger-firm-a',
       'page-a',
       'synthetic-psid-1',
       repeat('a', 64),
       'message:mid.synthetic.1',
       'message',
       'mid.synthetic.1',
       'text'::public.meta_messenger_message_type,
       'I would like to request a consultation.',
       '2026-07-23T12:00:00Z'::timestamptz,
       repeat('b', 64),
       '30000000-0000-0000-0000-000000000101',
       null
     ) $$,
  'a signed webhook boundary can ingest an inbound Messenger message'
);

select results_eq(
  $$ select count(*)::integer from public.meta_messenger_conversations
     where firm_id = '30000000-0000-0000-0000-0000000000a0' $$,
  $$ values (1::integer) $$,
  'the first message creates exactly one provisional conversation'
);

select results_eq(
  $$ select count(*)::integer from public.meta_messenger_messages
     where provider_message_id = 'mid.synthetic.1' $$,
  $$ values (1::integer) $$,
  'the inbound message is appended exactly once'
);

select results_eq(
  $$ select count(*)::integer from private.meta_messenger_identities
     where sender_psid = 'synthetic-psid-1' $$,
  $$ values (1::integer) $$,
  'the raw Page-scoped sender identifier is stored only in the private identity map'
);

select lives_ok(
  $$ select public.ingest_meta_messenger_message(
       'messenger-firm-a',
       'page-a',
       'synthetic-psid-1',
       repeat('a', 64),
       'message:mid.synthetic.1',
       'message',
       'mid.synthetic.1',
       'text'::public.meta_messenger_message_type,
       'I would like to request a consultation.',
       '2026-07-23T12:00:00Z'::timestamptz,
       repeat('b', 64),
       '30000000-0000-0000-0000-000000000102',
       null
     ) $$,
  'duplicate webhook delivery is safely accepted'
);

select results_eq(
  $$ select count(*)::integer from public.meta_messenger_messages
     where provider_message_id = 'mid.synthetic.1' $$,
  $$ values (1::integer) $$,
  'duplicate webhook delivery does not duplicate the message'
);

select lives_ok(
  $$ select public.record_meta_messenger_auto_ack(
       (select id from public.meta_messenger_conversations limit 1),
       'mid.synthetic.ack.1',
       'Approved static acknowledgement and consent request.',
       '30000000-0000-0000-0000-000000000103',
       'meta-auto-ack:test-conversation'
     ) $$,
  'the trusted worker records the approved automatic acknowledgement'
);

select results_eq(
  $$ select consent_status::text, status::text
     from public.meta_messenger_conversations limit 1 $$,
  $$ values ('requested'::text, 'awaiting_details'::text) $$,
  'the acknowledgement records that explicit consent was requested'
);

select pg_temp.act_as('authenticated', '30000000-0000-0000-0000-0000000000a1');

select throws_ok(
  $$ insert into public.meta_messenger_conversations
       (firm_id, page_id, sender_key_hash, last_message_at)
     values (
       '30000000-0000-0000-0000-0000000000a0',
       'page-a', repeat('c', 64), clock_timestamp()
     ) $$,
  '42501',
  null,
  'ordinary office users cannot directly write Messenger integration tables'
);

select throws_ok(
  $$ select public.convert_meta_messenger_conversation_to_inquiry(
       (select id from public.meta_messenger_conversations limit 1),
       'Synthetic Sender',
       'sender@example.test',
       '09170000000',
       'phone',
       'Messenger consultation inquiry',
       'The sender provided this general description through Messenger.',
       '30000000-0000-0000-0000-000000000104',
       '30000000-0000-0000-0000-000000000105'
     ) $$,
  '23514',
  null,
  'a formal inquiry cannot be created before the sender confirms consent'
);

select pg_temp.act_as('service_role');
select lives_ok(
  $$ select public.ingest_meta_messenger_message(
       'messenger-firm-a',
       'page-a',
       'synthetic-psid-1',
       repeat('a', 64),
       'message:mid.synthetic.yes',
       'message',
       'mid.synthetic.yes',
       'text'::public.meta_messenger_message_type,
       'YES',
       '2026-07-23T12:02:00Z'::timestamptz,
       repeat('d', 64),
       '30000000-0000-0000-0000-000000000106',
       'yes'
     ) $$,
  'the trusted webhook boundary records the sender exact YES reply'
);

select results_eq(
  $$ select consent_status::text, (consent_recorded_at is not null)
     from public.meta_messenger_conversations limit 1 $$,
  $$ values ('confirmed'::text, true) $$,
  'explicit Messenger consent becomes confirmed with a timestamp'
);

select pg_temp.act_as('authenticated', '30000000-0000-0000-0000-0000000000a1');
select lives_ok(
  $$ select public.convert_meta_messenger_conversation_to_inquiry(
       (select id from public.meta_messenger_conversations limit 1),
       'Synthetic Sender',
       'sender@example.test',
       '09170000000',
       'phone',
       'Messenger consultation inquiry',
       'The sender provided this general description through Messenger.',
       '30000000-0000-0000-0000-000000000104',
       '30000000-0000-0000-0000-000000000105'
     ) $$,
  'an authorized secretary can convert a consented conversation after review'
);

select results_eq(
  $$ select count(*)::integer from public.inquiries
     where consent_version = 'messenger-consent-v1' $$,
  $$ values (1::integer) $$,
  'conversion creates one formal immutable inquiry with the Messenger consent version'
);

select results_eq(
  $$ select status::text, (formal_inquiry_id is not null)
     from public.meta_messenger_conversations limit 1 $$,
  $$ values ('converted'::text, true) $$,
  'the provisional conversation links to the formal inquiry'
);

-- audit_events is intentionally admin-only through RLS; inspect it with the
-- test-only elevated role rather than weakening production audit visibility.
select pg_temp.act_as('postgres');
select results_eq(
  $$ select count(*)::integer from public.audit_events
     where event_type = 'meta_messenger.converted_to_inquiry' $$,
  $$ values (1::integer) $$,
  'conversion creates an attributed audit event'
);

select pg_temp.act_as('authenticated', '30000000-0000-0000-0000-0000000000b1');
select results_eq(
  $$ select count(*)::integer from public.meta_messenger_conversations $$,
  $$ values (0::integer) $$,
  'a member of another firm cannot see firm A Messenger conversations'
);
select results_eq(
  $$ select count(*)::integer from public.meta_messenger_messages $$,
  $$ values (0::integer) $$,
  'a member of another firm cannot see firm A Messenger messages'
);

select pg_temp.act_as('authenticated', '30000000-0000-0000-0000-0000000000c1');
select results_eq(
  $$ select count(*)::integer from public.meta_messenger_conversations $$,
  $$ values (0::integer) $$,
  'an authenticated non-member cannot see the office Messenger queue'
);

select pg_temp.act_as('postgres');
select throws_ok(
  $$ delete from public.meta_messenger_messages $$,
  '23514',
  null,
  'Messenger message history cannot be deleted even through an elevated path'
);

select * from finish();
rollback;
