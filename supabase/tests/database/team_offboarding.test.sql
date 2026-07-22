begin;

select plan(15);

select has_function(
  'public',
  'set_firm_membership_status',
  array['uuid','membership_status','text'],
  'controlled membership status function exists'
);

select is(
  has_function_privilege(
    'anon',
    'public.set_firm_membership_status(uuid,membership_status,text)',
    'EXECUTE'
  ),
  false,
  'anonymous role cannot suspend office access'
);

select is(
  has_function_privilege(
    'authenticated',
    'public.set_firm_membership_status(uuid,membership_status,text)',
    'EXECUTE'
  ),
  true,
  'authenticated callers may enter the controlled AAL2 boundary'
);

insert into public.firms (id, name, slug)
values ('13000000-0000-0000-0000-00000000f001', 'Synthetic Offboarding Firm', 'synthetic-offboarding-firm');

insert into auth.users (id, email) values
  ('13000000-0000-0000-0000-00000000f002', 'offboarding.admin@example.test'),
  ('13000000-0000-0000-0000-00000000f003', 'offboarding.target@example.test'),
  ('13000000-0000-0000-0000-00000000f004', 'offboarding.associate@example.test');

insert into public.firm_memberships (id, firm_id, user_id, role, workspace_profile, status) values
  (
    '13000000-0000-0000-0000-00000000f005',
    '13000000-0000-0000-0000-00000000f001',
    '13000000-0000-0000-0000-00000000f002',
    'managing_partner',
    'executive_command_center',
    'active'
  ),
  (
    '13000000-0000-0000-0000-00000000f006',
    '13000000-0000-0000-0000-00000000f001',
    '13000000-0000-0000-0000-00000000f003',
    'legal_secretary',
    'secretary_quick_desk',
    'active'
  ),
  (
    '13000000-0000-0000-0000-00000000f007',
    '13000000-0000-0000-0000-00000000f001',
    '13000000-0000-0000-0000-00000000f004',
    'associate',
    'dan_desk',
    'active'
  );

set local role authenticated;
select set_config(
  'request.jwt.claims',
  '{"sub":"13000000-0000-0000-0000-00000000f002","email":"offboarding.admin@example.test","role":"authenticated","aal":"aal1","is_anonymous":false}',
  true
);

select throws_ok(
  $$ select * from public.set_firm_membership_status(
    '13000000-0000-0000-0000-00000000f006',
    'disabled',
    'Synthetic AAL1 suspension attempt'
  ) $$,
  '42501',
  null,
  'AAL1 administrator cannot disable a membership'
);

select set_config(
  'request.jwt.claims',
  '{"sub":"13000000-0000-0000-0000-00000000f002","email":"offboarding.admin@example.test","role":"authenticated","aal":"aal2","is_anonymous":false}',
  true
);

select throws_ok(
  $$ select * from public.set_firm_membership_status(
    '13000000-0000-0000-0000-00000000f006',
    'disabled',
    'bad'
  ) $$,
  '23514',
  null,
  'suspension requires an attributable reason'
);

select lives_ok(
  $$ select * from public.set_firm_membership_status(
    '13000000-0000-0000-0000-00000000f006',
    'disabled',
    'Synthetic pilot offboarding test'
  ) $$,
  'AAL2 managing partner can disable another office membership'
);

select results_eq(
  $$ select status::text from public.firm_memberships
     where id = '13000000-0000-0000-0000-00000000f006' $$,
  $$ values ('disabled'::text) $$,
  'membership is immediately disabled'
);

set local role postgres;
select results_eq(
  $$ select count(*)::integer from public.audit_events
     where entity_table = 'firm_memberships'
       and entity_id = '13000000-0000-0000-0000-00000000f006'
       and event_type = 'firm_membership.disabled'
       and metadata ->> 'reason' = 'Synthetic pilot offboarding test' $$,
  $$ values (1::integer) $$,
  'suspension writes one named attributed audit event'
);

set local role authenticated;
select set_config(
  'request.jwt.claims',
  '{"sub":"13000000-0000-0000-0000-00000000f002","email":"offboarding.admin@example.test","role":"authenticated","aal":"aal2","is_anonymous":false}',
  true
);
select lives_ok(
  $$ select * from public.set_firm_membership_status(
    '13000000-0000-0000-0000-00000000f006',
    'disabled',
    'Idempotent retry after network interruption'
  ) $$,
  'retrying the same terminal membership status is harmless'
);

set local role postgres;
select results_eq(
  $$ select count(*)::integer from public.audit_events
     where entity_table = 'firm_memberships'
       and entity_id = '13000000-0000-0000-0000-00000000f006'
       and event_type = 'firm_membership.disabled' $$,
  $$ values (1::integer) $$,
  'idempotent retry does not duplicate the suspension audit event'
);

set local role authenticated;
select set_config(
  'request.jwt.claims',
  '{"sub":"13000000-0000-0000-0000-00000000f002","email":"offboarding.admin@example.test","role":"authenticated","aal":"aal2","is_anonymous":false}',
  true
);
select throws_ok(
  $$ select * from public.set_firm_membership_status(
    '13000000-0000-0000-0000-00000000f005',
    'disabled',
    'Attempt to disable the current administrator'
  ) $$,
  '23514',
  null,
  'administrator cannot disable their own membership'
);

select set_config(
  'request.jwt.claims',
  '{"sub":"13000000-0000-0000-0000-00000000f004","email":"offboarding.associate@example.test","role":"authenticated","aal":"aal2","is_anonymous":false}',
  true
);
select throws_ok(
  $$ select * from public.set_firm_membership_status(
    '13000000-0000-0000-0000-00000000f006',
    'active',
    'Unauthorized associate restoration attempt'
  ) $$,
  '42501',
  null,
  'non-administrator cannot restore office access'
);

select set_config(
  'request.jwt.claims',
  '{"sub":"13000000-0000-0000-0000-00000000f002","email":"offboarding.admin@example.test","role":"authenticated","aal":"aal2","is_anonymous":false}',
  true
);
select lives_ok(
  $$ select * from public.set_firm_membership_status(
    '13000000-0000-0000-0000-00000000f006',
    'active',
    'Synthetic pilot restoration test'
  ) $$,
  'AAL2 managing partner can restore office access'
);

select results_eq(
  $$ select status::text from public.firm_memberships
     where id = '13000000-0000-0000-0000-00000000f006' $$,
  $$ values ('active'::text) $$,
  'membership is active after controlled restoration'
);

set local role postgres;
select results_eq(
  $$ select count(*)::integer from public.audit_events
     where entity_table = 'firm_memberships'
       and entity_id = '13000000-0000-0000-0000-00000000f006'
       and event_type = 'firm_membership.restored'
       and metadata ->> 'reason' = 'Synthetic pilot restoration test' $$,
  $$ values (1::integer) $$,
  'restoration writes one named attributed audit event'
);

set local role authenticated;
select set_config(
  'request.jwt.claims',
  '{"sub":"13000000-0000-0000-0000-00000000f003","email":"offboarding.target@example.test","role":"authenticated","aal":"aal1","is_anonymous":false}',
  true
);
select results_eq(
  $$ select count(*)::integer from public.firm_memberships
     where user_id = '13000000-0000-0000-0000-00000000f003'
       and status = 'active' $$,
  $$ values (1::integer) $$,
  'restored user can again resolve an active membership'
);

select * from finish();
rollback;
