begin;

select plan(10);

select has_function(
  'public', 'intake_transition_allowed',
  'intake_transition_allowed exists'
);
select ok(
  public.intake_transition_allowed('pending', 'conflict_review'),
  'pending -> conflict_review is allowed'
);
select ok(
  not public.intake_transition_allowed('pending', 'converted'),
  'pending -> converted is blocked'
);

-- Fixtures
insert into public.firms (id, name, slug)
values ('00000000-0000-0000-0000-0000000000e1', 'Intake SM Firm', 'intake-sm-firm');

insert into auth.users (id, email) values ('a0000000-0000-0000-0000-0000000000e1', 'partner-e@test.com');

insert into public.firm_memberships (firm_id, user_id, role, status)
values ('00000000-0000-0000-0000-0000000000e1', 'a0000000-0000-0000-0000-0000000000e1', 'managing_partner', 'active');

-- Seed intakes directly in each starting state (INSERT is intentionally unguarded).
insert into public.intakes (id, firm_id, intake_reference, status) values
  ('e0000000-0000-0000-0000-000000000001', '00000000-0000-0000-0000-0000000000e1', 'INT-SM-1', 'pending'),
  ('e0000000-0000-0000-0000-000000000002', '00000000-0000-0000-0000-0000000000e1', 'INT-SM-2', 'conflict_review'),
  ('e0000000-0000-0000-0000-000000000003', '00000000-0000-0000-0000-0000000000e1', 'INT-SM-3', 'cleared'),
  ('e0000000-0000-0000-0000-000000000004', '00000000-0000-0000-0000-0000000000e1', 'INT-SM-4', 'consultation_scheduled'),
  ('e0000000-0000-0000-0000-000000000005', '00000000-0000-0000-0000-0000000000e1', 'INT-SM-5', 'rejected'),
  ('e0000000-0000-0000-0000-000000000006', '00000000-0000-0000-0000-0000000000e1', 'INT-SM-6', 'pending');

select set_config('request.jwt.claims', '{"sub": "a0000000-0000-0000-0000-0000000000e1"}', true);
select set_config('role', 'authenticated', true);

-- Allowed forward transitions
select lives_ok(
  $$ update public.intakes set status = 'conflict_review' where id = 'e0000000-0000-0000-0000-000000000001' $$,
  'pending -> conflict_review is allowed'
);
select lives_ok(
  $$ update public.intakes set status = 'cleared' where id = 'e0000000-0000-0000-0000-000000000002' $$,
  'conflict_review -> cleared is allowed'
);
select lives_ok(
  $$ update public.intakes set status = 'consultation_scheduled' where id = 'e0000000-0000-0000-0000-000000000003' $$,
  'cleared -> consultation_scheduled is allowed'
);
select lives_ok(
  $$ update public.intakes set status = 'converted' where id = 'e0000000-0000-0000-0000-000000000004' $$,
  'consultation_scheduled -> converted is allowed'
);

-- A non-status field edit is always allowed
select lives_ok(
  $$ update public.intakes set summary = 'edited' where id = 'e0000000-0000-0000-0000-000000000005' $$,
  'A same-status field edit is allowed even on a terminal intake'
);

-- Blocked transitions
select throws_ok(
  $$ update public.intakes set status = 'converted' where id = 'e0000000-0000-0000-0000-000000000006' $$,
  '23514', NULL,
  'pending -> converted is blocked (skips the workflow)'
);
select throws_ok(
  $$ update public.intakes set status = 'pending' where id = 'e0000000-0000-0000-0000-000000000005' $$,
  '23514', NULL,
  'rejected is terminal and cannot be reactivated'
);

select * from finish();
rollback;
