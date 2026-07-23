begin;

select plan(26);

select has_table('public', 'meta_messenger_reply_drafts', 'Messenger reply draft register exists');
select has_function(
  'public', 'create_meta_messenger_reply_draft',
  array['uuid','text','uuid','text'],
  'controlled reply draft creation exists'
);
select has_function(
  'public', 'approve_meta_messenger_reply',
  array['uuid','bigint','uuid'],
  'lawyer approval function exists'
);
select has_function(
  'public', 'complete_meta_messenger_reply_send',
  array['uuid','uuid','text'],
  'trusted delivery completion function exists'
);

insert into public.firms (id, name, slug) values
  ('31000000-0000-0000-0000-0000000000a0', 'Messenger Reply Firm A', 'messenger-reply-a'),
  ('31000000-0000-0000-0000-0000000000b0', 'Messenger Reply Firm B', 'messenger-reply-b');

insert into auth.users (id, email) values
  ('31000000-0000-0000-0000-0000000000a1', 'secretary.reply.a@test.com'),
  ('31000000-0000-0000-0000-0000000000a2', 'associate.reply.a@test.com'),
  ('31000000-0000-0000-0000-0000000000b1', 'partner.reply.b@test.com'),
  ('31000000-0000-0000-0000-0000000000c1', 'outsider.reply@test.com');

insert into public.firm_memberships (firm_id, user_id, role, status) values
  ('31000000-0000-0000-0000-0000000000a0', '31000000-0000-0000-0000-0000000000a1', 'legal_secretary', 'active'),
  ('31000000-0000-0000-0000-0000000000a0', '31000000-0000-0000-0000-0000000000a2', 'associate', 'active'),
  ('31000000-0000-0000-0000-0000000000b0', '31000000-0000-0000-0000-0000000000b1', 'managing_partner', 'active');

create or replace function pg_temp.act_as(p_role text, p_user uuid default null, p_anon boolean default false)
returns void language plpgsql as $$
begin
  perform set_config('role', p_role, true);
  perform set_config(
    'request.jwt.claims',
    case
      when p_user is null then json_build_object('role', p_role)::text
      else json_build_object('sub', p_user::text, 'role', p_role, 'is_anonymous', p_anon)::text
    end,
    true
  );
end;
$$;

select pg_temp.act_as('service_role');
select lives_ok(
  $$ select public.ingest_meta_messenger_message(
       'messenger-reply-a', 'reply-page-a', 'synthetic-reply-psid', repeat('a', 64),
       'message:mid.reply.inbound.1', 'message', 'mid.reply.inbound.1',
       'text'::public.meta_messenger_message_type,
       'Can the office call me tomorrow?', '2026-07-23T13:00:00Z'::timestamptz,
       repeat('b', 64), '31000000-0000-0000-0000-000000000101', null
     ) $$,
  'trusted webhook creates the conversation used by the reply workflow'
);

select pg_temp.act_as('authenticated', '31000000-0000-0000-0000-0000000000a1');
select lives_ok(
  $$ select public.create_meta_messenger_reply_draft(
       (select id from public.meta_messenger_conversations where firm_id = '31000000-0000-0000-0000-0000000000a0'),
       'Thank you. The office will review your message and call you about scheduling.',
       '31000000-0000-0000-0000-000000000102',
       '31000000-0000-0000-0000-000000000103'
     ) $$,
  'secretary can save an administrative reply draft'
);

select lives_ok(
  $$ select public.create_meta_messenger_reply_draft(
       (select id from public.meta_messenger_conversations where firm_id = '31000000-0000-0000-0000-0000000000a0'),
       'Thank you. The office will review your message and call you about scheduling.',
       '31000000-0000-0000-0000-000000000104',
       '31000000-0000-0000-0000-000000000103'
     ) $$,
  'retrying the same reply draft idempotency key is safe'
);

select results_eq(
  $$ select count(*)::integer from public.meta_messenger_reply_drafts
     where firm_id = '31000000-0000-0000-0000-0000000000a0' $$,
  $$ values (1::integer) $$,
  'idempotent retry creates only one draft'
);

select throws_ok(
  $$ update public.meta_messenger_reply_drafts set body = 'Bypass attempt' $$,
  '42501', null,
  'ordinary office users cannot bypass controlled reply RPCs'
);

select lives_ok(
  $$ select public.update_meta_messenger_reply_draft(
       (select id from public.meta_messenger_reply_drafts limit 1),
       'Thank you. The office received your message and will call after it is reviewed.',
       1, '31000000-0000-0000-0000-000000000105'
     ) $$,
  'the secretary can revise her own draft'
);

select lives_ok(
  $$ select public.submit_meta_messenger_reply_for_approval(
       (select id from public.meta_messenger_reply_drafts limit 1),
       2, '31000000-0000-0000-0000-000000000106'
     ) $$,
  'the secretary can submit the draft for lawyer approval'
);

select results_eq(
  $$ select status::text, row_version from public.meta_messenger_reply_drafts limit 1 $$,
  $$ values ('pending_approval'::text, 3::bigint) $$,
  'submission enters the lawyer approval queue'
);

select throws_ok(
  $$ select public.approve_meta_messenger_reply(
       (select id from public.meta_messenger_reply_drafts limit 1),
       3, '31000000-0000-0000-0000-000000000107'
     ) $$,
  '42501', null,
  'the secretary cannot approve her own Messenger reply'
);

select pg_temp.act_as('authenticated', '31000000-0000-0000-0000-0000000000a2');
select lives_ok(
  $$ select public.return_meta_messenger_reply(
       (select id from public.meta_messenger_reply_drafts limit 1),
       'Please remove the scheduling promise and say the office will contact the sender.',
       3, '31000000-0000-0000-0000-000000000108'
     ) $$,
  'a lawyer can return the draft with instructions'
);

select results_eq(
  $$ select status::text, (review_note is not null), row_version
     from public.meta_messenger_reply_drafts limit 1 $$,
  $$ values ('returned'::text, true, 4::bigint) $$,
  'returned reply keeps the lawyer instruction and advances version'
);

select pg_temp.act_as('authenticated', '31000000-0000-0000-0000-0000000000a1');
select lives_ok(
  $$ select public.update_meta_messenger_reply_draft(
       (select id from public.meta_messenger_reply_drafts limit 1),
       'Thank you. The office received your message. An office representative will contact you after review.',
       4, '31000000-0000-0000-0000-000000000109'
     ) $$,
  'the secretary can correct a returned reply'
);

select lives_ok(
  $$ select public.submit_meta_messenger_reply_for_approval(
       (select id from public.meta_messenger_reply_drafts limit 1),
       5, '31000000-0000-0000-0000-000000000110'
     ) $$,
  'the corrected reply can be resubmitted'
);

select pg_temp.act_as('authenticated', '31000000-0000-0000-0000-0000000000a2');
select lives_ok(
  $$ select public.approve_meta_messenger_reply(
       (select id from public.meta_messenger_reply_drafts limit 1),
       6, '31000000-0000-0000-0000-000000000111'
     ) $$,
  'an associate lawyer can approve the corrected administrative reply'
);

select pg_temp.act_as('authenticated', '31000000-0000-0000-0000-0000000000a1');
select lives_ok(
  $$ select public.claim_meta_messenger_reply_for_send(
       (select id from public.meta_messenger_reply_drafts limit 1),
       7, '31000000-0000-0000-0000-000000000112'
     ) $$,
  'secretary may send only after the lawyer approval is recorded'
);

select pg_temp.act_as('service_role');
select results_eq(
  $$ select
       public.get_meta_messenger_reply_delivery_target(
         (select id from public.meta_messenger_reply_drafts limit 1),
         '31000000-0000-0000-0000-000000000112'
       ) ->> 'sender_psid' $$,
  $$ values ('synthetic-reply-psid'::text) $$,
  'only the trusted integration path resolves the raw Page-scoped recipient identity'
);

select lives_ok(
  $$ select public.complete_meta_messenger_reply_send(
       (select id from public.meta_messenger_reply_drafts limit 1),
       '31000000-0000-0000-0000-000000000112',
       'mid.reply.outbound.1'
     ) $$,
  'trusted integration records a Meta-accepted reply as sent'
);

select results_eq(
  $$ select status::text, (sent_message_id is not null), row_version
     from public.meta_messenger_reply_drafts limit 1 $$,
  $$ values ('sent'::text, true, 9::bigint) $$,
  'the reply becomes sent only after delivery completion'
);

select results_eq(
  $$ select direction::text, status::text, created_by, approved_by
     from public.meta_messenger_messages
     where provider_message_id = 'mid.reply.outbound.1' $$,
  $$ values (
       'outbound'::text, 'sent'::text,
       '31000000-0000-0000-0000-0000000000a1'::uuid,
       '31000000-0000-0000-0000-0000000000a2'::uuid
     ) $$,
  'the message ledger preserves author and approving lawyer separately'
);

select pg_temp.act_as('postgres');
select results_eq(
  $$ select count(*)::integer from public.audit_events
     where event_type in (
       'meta_messenger.reply_draft_created',
       'meta_messenger.reply_submitted',
       'meta_messenger.reply_returned',
       'meta_messenger.reply_approved',
       'meta_messenger.reply_send_claimed',
       'meta_messenger.reply_sent'
     ) $$,
  $$ values (7::integer) $$,
  'reply lifecycle writes the expected attributed audit events'
);

select pg_temp.act_as('authenticated', '31000000-0000-0000-0000-0000000000b1');
select results_eq(
  $$ select count(*)::integer from public.meta_messenger_reply_drafts $$,
  $$ values (0::integer) $$,
  'another firm cannot see the reply approval record'
);

select pg_temp.act_as('authenticated', '31000000-0000-0000-0000-0000000000c1');
select results_eq(
  $$ select count(*)::integer from public.meta_messenger_reply_drafts $$,
  $$ values (0::integer) $$,
  'an authenticated non-member cannot see Messenger reply drafts'
);

select pg_temp.act_as('postgres');
select throws_ok(
  $$ delete from public.meta_messenger_reply_drafts $$,
  '23514', null,
  'reply approval history cannot be deleted even through an elevated path'
);

select * from finish();
rollback;
