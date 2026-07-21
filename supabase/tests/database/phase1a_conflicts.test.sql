begin;

select plan(19);

-- Schema tests
select has_table('public', 'conflict_checks', 'Table conflict_checks exists');
select has_table('public', 'conflict_candidates', 'Table conflict_candidates exists');
select has_table('public', 'recommendations', 'Table recommendations exists');
select has_table('public', 'conflict_decisions', 'Table conflict_decisions exists');

-- Constraints
select col_is_pk('public', 'conflict_checks', 'id', 'conflict_checks has primary key');
select has_fk('public', 'conflict_checks', 'Table conflict_checks has foreign keys');
select col_not_null('public', 'conflict_checks', 'intake_id', 'conflict_checks intake_id is not null');

select col_is_pk('public', 'recommendations', 'id', 'recommendations has primary key');
select col_not_null('public', 'recommendations', 'content', 'recommendations content is not null');

-- Functions
select has_function('public', 'execute_conflict_search', array['uuid', 'uuid', 'uuid'], 'execute_conflict_search exists');

-- Setup test data
insert into public.firms (id, name, slug) values ('00000000-0000-0000-0000-000000000001', 'Test Firm', 'test-firm-c');

insert into auth.users (id, email) values ('10000000-0000-0000-0000-000000000001', 'admin@test.com');
insert into auth.users (id, email) values ('20000000-0000-0000-0000-000000000002', 'associate@test.com');
insert into auth.users (id, email) values ('30000000-0000-0000-0000-000000000003', 'secretary@test.com');

insert into public.firm_memberships (firm_id, user_id, role, status)
values ('00000000-0000-0000-0000-000000000001', '10000000-0000-0000-0000-000000000001', 'managing_partner', 'active');

insert into public.firm_memberships (firm_id, user_id, role, status)
values ('00000000-0000-0000-0000-000000000001', '20000000-0000-0000-0000-000000000002', 'associate', 'active');

insert into public.firm_memberships (firm_id, user_id, role, status)
values ('00000000-0000-0000-0000-000000000001', '30000000-0000-0000-0000-000000000003', 'legal_secretary', 'active');

insert into public.inquiries (id, firm_id, full_name, email, preferred_contact, subject, message, consent_at, status, public_reference, consent_version, idempotency_key, submission_request_id)
values (
  '40000000-0000-0000-0000-000000000004',
  '00000000-0000-0000-0000-000000000001',
  'Conflict Check Test',
  'conflict@test.com',
  'email',
  'Conflict',
  'Conflict test message with enough detail.',
  now(),
  'reviewing',
  'INQ-1234567812345678',
  'test',
  gen_random_uuid(),
  gen_random_uuid()
);

insert into public.intakes (id, firm_id, inquiry_id, intake_reference, status)
values ('50000000-0000-0000-0000-000000000005', '00000000-0000-0000-0000-000000000001', '40000000-0000-0000-0000-000000000004', 'INT-C-1234', 'conflict_review');

-- Test conflict search function
select set_config('request.jwt.claims', '{"sub": "10000000-0000-0000-0000-000000000001"}', true);
select set_config('role', 'authenticated', true);

select lives_ok(
  $$ select public.execute_conflict_search('00000000-0000-0000-0000-000000000001'::uuid, '50000000-0000-0000-0000-000000000005'::uuid, '10000000-0000-0000-0000-000000000001'::uuid) $$,
  'execute_conflict_search succeeds'
);

select results_eq(
  $$ select count(*)::integer from public.conflict_checks where intake_id = '50000000-0000-0000-0000-000000000005'::uuid $$,
  $$ values (1::integer) $$,
  'conflict_check created'
);

-- Test Associate Recommendations RLS (Should Succeed)
select set_config('request.jwt.claims', '{"sub": "20000000-0000-0000-0000-000000000002"}', true);
select lives_ok(
  $$ insert into public.recommendations (firm_id, intake_id, author_id, content) values ('00000000-0000-0000-0000-000000000001', '50000000-0000-0000-0000-000000000005', '20000000-0000-0000-0000-000000000002', 'Looks good') $$,
  'Associate can create recommendation'
);

-- Test Associate Conflict Decisions RLS (Should Fail)
select throws_ok(
  $$ insert into public.conflict_decisions (firm_id, intake_id, check_id, disposition, lawyer_id)
     select '00000000-0000-0000-0000-000000000001', '50000000-0000-0000-0000-000000000005', id, 'clear', '20000000-0000-0000-0000-000000000002' from public.conflict_checks $$,
  '42501',
  'new row violates row-level security policy for table "conflict_decisions"',
  'Associate cannot create final decision'
);

-- Test Secretary Recommendations RLS (Should Fail)
select set_config('request.jwt.claims', '{"sub": "30000000-0000-0000-0000-000000000003"}', true);
select throws_ok(
  $$ insert into public.recommendations (firm_id, intake_id, author_id, content) values ('00000000-0000-0000-0000-000000000001', '50000000-0000-0000-0000-000000000005', '30000000-0000-0000-0000-000000000003', 'I think it is ok') $$,
  '42501',
  'new row violates row-level security policy for table "recommendations"',
  'Secretary cannot create recommendation'
);

-- Test Managing Partner Conflict Decisions RLS (Should Succeed)
select set_config('request.jwt.claims', '{"sub": "10000000-0000-0000-0000-000000000001"}', true);
select lives_ok(
  $$ insert into public.conflict_decisions (firm_id, intake_id, check_id, disposition, lawyer_id)
     select '00000000-0000-0000-0000-000000000001', '50000000-0000-0000-0000-000000000005', id, 'clear', '10000000-0000-0000-0000-000000000001' from public.conflict_checks $$,
  'Managing Partner can create final decision'
);

-- Switch to anon to verify RLS blocks
select set_config('role', 'anon', true);
select results_eq(
  $$ select count(*)::integer from public.conflict_decisions $$,
  $$ values (0::integer) $$,
  'Anon cannot see decisions'
);

select throws_ok(
  $$ update public.recommendations set content = 'hacked' $$,
  '42501',
  'new row violates row-level security policy for table "recommendations"',
  'Anon cannot update recommendations'
);

select throws_ok(
  $$ delete from public.conflict_decisions $$,
  '42501',
  'new row violates row-level security policy for table "conflict_decisions"',
  'Anon cannot delete decisions'
);

select * from finish();
rollback;
