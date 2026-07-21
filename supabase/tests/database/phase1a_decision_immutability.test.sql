begin;

select plan(20);

-- Helper function exists and encodes the lifecycle
select has_function(
  'public', 'recommendation_transition_allowed',
  'recommendation_transition_allowed exists'
);
select ok(
  public.recommendation_transition_allowed('draft', 'ready_for_review'),
  'draft -> ready_for_review is allowed'
);
select ok(
  not public.recommendation_transition_allowed('accepted', 'ready_for_review'),
  'accepted -> ready_for_review is blocked'
);

-- RLS independently matches the append-only ledger contract.
select results_eq(
  $$ select count(*)::integer
     from pg_policies
     where schemaname = 'public'
       and tablename = 'conflict_decisions'
       and policyname = 'conflict_decisions_insert'
       and cmd = 'INSERT' $$,
  $$ values (1::integer) $$,
  'Exactly one canonical conflict decision insert policy exists'
);
select results_eq(
  $$ select count(*)::integer
     from pg_policies
     where schemaname = 'public'
       and tablename = 'conflict_decisions'
       and cmd = 'UPDATE' $$,
  $$ values (0::integer) $$,
  'Conflict decisions expose no UPDATE policy'
);
select results_eq(
  $$ select count(*)::integer
     from pg_policies
     where schemaname = 'public'
       and tablename = 'conflict_decisions'
       and cmd = 'DELETE' $$,
  $$ values (0::integer) $$,
  'Conflict decisions expose no DELETE policy'
);
select results_eq(
  $$ select count(*)::integer
     from pg_policies
     where schemaname = 'public'
       and tablename = 'conflict_decisions'
       and policyname like 'conflict_decisions_write%' $$,
  $$ values (0::integer) $$,
  'No legacy generated conflict decision write policies remain'
);

-- Fixtures
insert into public.firms (id, name, slug)
values ('00000000-0000-0000-0000-0000000000d1', 'Decision Firm', 'decision-firm');

insert into auth.users (id, email) values ('a0000000-0000-0000-0000-0000000000d1', 'partner-d@test.com');
insert into auth.users (id, email) values ('b0000000-0000-0000-0000-0000000000d2', 'associate-d@test.com');

insert into public.firm_memberships (firm_id, user_id, role, status)
values ('00000000-0000-0000-0000-0000000000d1', 'a0000000-0000-0000-0000-0000000000d1', 'managing_partner', 'active');
insert into public.firm_memberships (firm_id, user_id, role, status)
values ('00000000-0000-0000-0000-0000000000d1', 'b0000000-0000-0000-0000-0000000000d2', 'associate', 'active');

insert into public.inquiries (id, firm_id, full_name, email, preferred_contact, subject, message, consent_at, status, public_reference, consent_version, idempotency_key, submission_request_id)
values ('c0000000-0000-0000-0000-0000000000d1', '00000000-0000-0000-0000-0000000000d1', 'Rec Test', 'rec@test.com', 'email', 'Rec', 'Recommendation lifecycle message.', now(), 'reviewing', 'INQ-2234567812345678', 'test', gen_random_uuid(), gen_random_uuid());

-- Intake A: recommendation lifecycle. Intake B: decision immutability.
insert into public.intakes (id, firm_id, inquiry_id, intake_reference, status)
values ('d0000000-0000-0000-0000-00000000000a', '00000000-0000-0000-0000-0000000000d1', 'c0000000-0000-0000-0000-0000000000d1', 'INT-D-A', 'conflict_review');
insert into public.intakes (id, firm_id, intake_reference, status)
values ('d0000000-0000-0000-0000-00000000000b', '00000000-0000-0000-0000-0000000000d1', 'INT-D-B', 'conflict_review');

insert into public.conflict_checks (id, firm_id, intake_id, status)
values ('e0000000-0000-0000-0000-00000000000b', '00000000-0000-0000-0000-0000000000d1', 'd0000000-0000-0000-0000-00000000000b', 'completed');

select set_config('role', 'authenticated', true);

-- Recommendation authored by the associate (Dan)
select set_config('request.jwt.claims', '{"sub": "b0000000-0000-0000-0000-0000000000d2"}', true);
select lives_ok(
  $$ insert into public.recommendations (firm_id, intake_id, author_id, status, content)
     values ('00000000-0000-0000-0000-0000000000d1', 'd0000000-0000-0000-0000-00000000000a', 'b0000000-0000-0000-0000-0000000000d2', 'draft', 'Initial analysis.') $$,
  'Associate can author a draft recommendation'
);
select lives_ok(
  $$ update public.recommendations set status = 'ready_for_review'
     where intake_id = 'd0000000-0000-0000-0000-00000000000a' $$,
  'Associate can submit for lawyer review'
);
-- Associate may NOT accept their own recommendation (lawyer-only authority)
select throws_ok(
  $$ update public.recommendations set status = 'accepted'
     where intake_id = 'd0000000-0000-0000-0000-00000000000a' $$,
  '42501', NULL,
  'Associate cannot accept a recommendation'
);

-- Lawyer (managing partner) review
select set_config('request.jwt.claims', '{"sub": "a0000000-0000-0000-0000-0000000000d1"}', true);
select lives_ok(
  $$ update public.recommendations set status = 'accepted'
     where intake_id = 'd0000000-0000-0000-0000-00000000000a' $$,
  'Lawyer can accept a recommendation'
);
-- Accepted is locked from content edits
select throws_ok(
  $$ update public.recommendations set content = 'edited after acceptance'
     where intake_id = 'd0000000-0000-0000-0000-00000000000a' $$,
  '23514', NULL,
  'Accepted recommendation is locked from edits'
);
-- Accepted may only move to superseded
select throws_ok(
  $$ update public.recommendations set status = 'ready_for_review'
     where intake_id = 'd0000000-0000-0000-0000-00000000000a' $$,
  '23514', NULL,
  'Accepted recommendation cannot reopen to ready_for_review'
);
select lives_ok(
  $$ update public.recommendations set status = 'superseded'
     where intake_id = 'd0000000-0000-0000-0000-00000000000a' $$,
  'Accepted recommendation can be superseded'
);

-- Conflict decision ledger (Intake B), authored by the lawyer
select lives_ok(
  $$ insert into public.conflict_decisions (firm_id, intake_id, check_id, disposition, conditions, lawyer_id)
     values ('00000000-0000-0000-0000-0000000000d1', 'd0000000-0000-0000-0000-00000000000b', 'e0000000-0000-0000-0000-00000000000b', 'request_info', 'Need more detail.', 'a0000000-0000-0000-0000-0000000000d1') $$,
  'Lawyer can record a request_info decision'
);
select lives_ok(
  $$ insert into public.conflict_decisions (firm_id, intake_id, check_id, disposition, conditions, lawyer_id)
     values ('00000000-0000-0000-0000-0000000000d1', 'd0000000-0000-0000-0000-00000000000b', 'e0000000-0000-0000-0000-00000000000b', 'clear', 'No conflict.', 'a0000000-0000-0000-0000-0000000000d1') $$,
  'request_info can be followed by a terminal clear'
);
-- A terminal decision now exists; no further decision is allowed
select throws_ok(
  $$ insert into public.conflict_decisions (firm_id, intake_id, check_id, disposition, conditions, lawyer_id)
     values ('00000000-0000-0000-0000-0000000000d1', 'd0000000-0000-0000-0000-00000000000b', 'e0000000-0000-0000-0000-00000000000b', 'block', 'Change of mind.', 'a0000000-0000-0000-0000-0000000000d1') $$,
  '23514', NULL,
  'A final decision cannot be overturned by a new decision'
);

-- Hard immutability at the table owner level (bypasses RLS): the triggers still fire
select set_config('role', 'postgres', true);
select throws_ok(
  $$ update public.conflict_decisions set disposition = 'block'
     where intake_id = 'd0000000-0000-0000-0000-00000000000b' $$,
  '23514', NULL,
  'Recorded conflict decisions cannot be updated'
);
select throws_ok(
  $$ delete from public.conflict_decisions
     where intake_id = 'd0000000-0000-0000-0000-00000000000b' $$,
  '23514', NULL,
  'Recorded conflict decisions cannot be deleted'
);
select results_eq(
  $$ select count(*)::integer from public.conflict_decisions where intake_id = 'd0000000-0000-0000-0000-00000000000b' $$,
  $$ values (2::integer) $$,
  'The decision ledger preserves every recorded decision'
);

select * from finish();
rollback;
