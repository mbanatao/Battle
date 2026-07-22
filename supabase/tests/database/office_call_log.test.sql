begin;

select plan(21);

select has_table('public', 'office_calls', 'office call register exists');
select has_table('public', 'office_call_events', 'append-only call event ledger exists');
select has_function(
  'public',
  'record_office_call',
  array[
    'uuid','text','text','text','text','text','office_call_priority',
    'boolean','text','timestamp with time zone','timestamp with time zone'
  ],
  'controlled call-recording function exists'
);
select has_function(
  'public',
  'update_office_call_status',
  array['uuid','office_call_status','text','timestamp with time zone','text'],
  'controlled call-follow-up function exists'
);

insert into public.firms (id, name, slug)
values ('10000000-0000-0000-0000-00000000c001', 'Call Test Firm', 'call-test-firm');

insert into auth.users (id, email) values
  ('10000000-0000-0000-0000-00000000c002', 'call.secretary@test.com'),
  ('10000000-0000-0000-0000-00000000c003', 'call.billing@test.com');

insert into public.firm_memberships (firm_id, user_id, role, status) values
  ('10000000-0000-0000-0000-00000000c001', '10000000-0000-0000-0000-00000000c002', 'legal_secretary', 'active'),
  ('10000000-0000-0000-0000-00000000c001', '10000000-0000-0000-0000-00000000c003', 'billing', 'active');

select set_config('role', 'authenticated', true);
select set_config(
  'request.jwt.claims',
  '{"sub":"10000000-0000-0000-0000-00000000c002","is_anonymous":false}',
  true
);

select lives_ok(
  $$ select public.record_office_call(
    '10000000-0000-0000-0000-00000000c001',
    'Synthetic Caller',
    '+63 917 000 0000',
    'caller@example.test',
    'Consultation follow-up',
    'Please return this synthetic call.',
    'normal',
    false,
    null,
    null,
    now() - interval '1 minute'
  ) $$,
  'authorized secretary can record an incoming office call'
);

select results_eq(
  $$ select caller_name, status::text, priority::text, row_version
     from public.office_calls
     where caller_name = 'Synthetic Caller' $$,
  $$ values ('Synthetic Caller'::text, 'new'::text, 'normal'::text, 1::bigint) $$,
  'call recording creates the expected open register row'
);

select results_eq(
  $$ select event_type::text, to_status::text
     from public.office_call_events
     where call_id = (select id from public.office_calls where caller_name = 'Synthetic Caller') $$,
  $$ values ('received'::text, 'new'::text) $$,
  'call recording appends the initial received event'
);

select throws_ok(
  $$ insert into public.office_calls (
       firm_id, caller_name, phone, subject, message, created_by, updated_by
     ) values (
       '10000000-0000-0000-0000-00000000c001',
       'Direct Writer',
       '12345',
       'Bypass',
       'This should never be inserted directly.',
       '10000000-0000-0000-0000-00000000c002',
       '10000000-0000-0000-0000-00000000c002'
     ) $$,
  '42501',
  null,
  'authenticated users cannot bypass the controlled call service'
);

select lives_ok(
  $$ select * from public.update_office_call_status(
    (select id from public.office_calls where caller_name = 'Synthetic Caller'),
    'callback_needed',
    'Atty. Synthetic',
    now() + interval '1 hour',
    'Return call requested'
  ) $$,
  'an open message can be routed to a named callback owner and due time'
);

select results_eq(
  $$ select status::text, callback_for, (callback_due_at is not null), row_version
     from public.office_calls
     where caller_name = 'Synthetic Caller' $$,
  $$ values ('callback_needed'::text, 'Atty. Synthetic'::text, true, 2::bigint) $$,
  'callback routing updates current state and optimistic version'
);

select results_eq(
  $$ select count(*)::integer
     from public.office_call_events
     where call_id = (select id from public.office_calls where caller_name = 'Synthetic Caller') $$,
  $$ values (2::integer) $$,
  'callback routing appends rather than rewriting call history'
);

select lives_ok(
  $$ select * from public.update_office_call_status(
    (select id from public.office_calls where caller_name = 'Synthetic Caller'),
    'completed',
    null,
    null,
    'Synthetic callback completed'
  ) $$,
  'a callback can be marked completed with an attributed note'
);

select results_eq(
  $$ select status::text, (closed_at is not null), (closed_by is not null), row_version
     from public.office_calls
     where caller_name = 'Synthetic Caller' $$,
  $$ values ('completed'::text, true, true, 3::bigint) $$,
  'completion closes the current call row without deleting it'
);

select throws_ok(
  $$ select * from public.update_office_call_status(
    (select id from public.office_calls where caller_name = 'Synthetic Caller'),
    'callback_needed',
    'Atty. Synthetic',
    now() + interval '2 hours',
    null
  ) $$,
  '23514',
  null,
  'closed calls are terminal and cannot be silently reopened'
);

select results_eq(
  $$ select count(*)::integer
     from public.office_call_events
     where call_id = (select id from public.office_calls where caller_name = 'Synthetic Caller') $$,
  $$ values (3::integer) $$,
  'received, callback and completion events remain preserved'
);

select set_config('role', 'postgres', true);
select results_eq(
  $$ select count(*)::integer
     from public.audit_events
     where entity_table = 'office_calls'
       and entity_id = (select id from public.office_calls where caller_name = 'Synthetic Caller')
       and event_type like 'office_call.%' $$,
  $$ values (3::integer) $$,
  'each successful transition emits a named audit event'
);

select set_config('role', 'authenticated', true);
select set_config(
  'request.jwt.claims',
  '{"sub":"10000000-0000-0000-0000-00000000c003","is_anonymous":false}',
  true
);
select throws_ok(
  $$ select public.record_office_call(
    '10000000-0000-0000-0000-00000000c001',
    'Unauthorized Caller', '12345', null, 'Denied', 'Billing role cannot operate calls.',
    'normal', false, null, null, now()
  ) $$,
  '42501',
  null,
  'a firm role outside the call-operating set cannot record calls'
);

select results_eq(
  $$ select count(*)::integer from public.office_calls $$,
  $$ values (1::integer) $$,
  'an authenticated firm member can read only the firm call register allowed by RLS'
);

select set_config(
  'request.jwt.claims',
  '{"sub":"10000000-0000-0000-0000-00000000c002","is_anonymous":true}',
  true
);
select throws_ok(
  $$ select public.record_office_call(
    '10000000-0000-0000-0000-00000000c001',
    'Anonymous Caller', '12345', null, 'Denied', 'Anonymous identity cannot record calls.',
    'normal', false, null, null, now()
  ) $$,
  '42501',
  null,
  'anonymous authenticated identities cannot operate the office call register'
);

select set_config('role', 'postgres', true);
select throws_ok(
  $$ update public.office_call_events set note = 'rewritten' $$,
  '23514',
  null,
  'call event history remains append-only even for elevated database paths'
);

select results_eq(
  $$ select count(*)::integer
     from pg_policies
     where schemaname = 'public'
       and tablename in ('office_calls', 'office_call_events')
       and policyname = 'require_permanent_user'
       and permissive = 'RESTRICTIVE'
       and cmd = 'ALL' $$,
  $$ values (2::integer) $$,
  'both call tables retain the permanent-user guard'
);

select * from finish();
rollback;
