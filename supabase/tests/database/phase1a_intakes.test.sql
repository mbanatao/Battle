begin;

select plan(24);

-- Schema tests
select has_table('public', 'intakes', 'Table intakes exists');
select has_table('public', 'intake_parties', 'Table intake_parties exists');
select has_table('public', 'referral_attributions', 'Table referral_attributions exists');
select has_table('public', 'contact_relationships', 'Table contact_relationships exists');

-- Constraints
select col_is_pk('public', 'intakes', 'id', 'intakes has primary key');
select has_fk('public', 'intakes', 'Table intakes has foreign keys');
select col_not_null('public', 'intakes', 'firm_id', 'intakes firm_id is not null');
select col_not_null('public', 'intakes', 'intake_reference', 'intakes intake_reference is not null');

select col_is_pk('public', 'intake_parties', 'id', 'intake_parties has primary key');
select has_fk('public', 'intake_parties', 'Table intake_parties has foreign keys');

-- Functions
select has_function('public', 'convert_inquiry_to_intake', array['uuid', 'uuid', 'uuid'], 'convert_inquiry_to_intake exists');

-- Setup test data
insert into public.firms (id, name, slug) values ('00000000-0000-0000-0000-000000000001', 'Test Firm', 'test-firm');
insert into auth.users (id, email) values ('10000000-0000-0000-0000-000000000001', 'admin@test.com');
insert into auth.users (id, email) values ('20000000-0000-0000-0000-000000000002', 'user@test.com');

insert into public.firm_memberships (firm_id, user_id, role, status)
values ('00000000-0000-0000-0000-000000000001', '10000000-0000-0000-0000-000000000001', 'firm_admin', 'active');

insert into public.firm_memberships (firm_id, user_id, role, status)
values ('00000000-0000-0000-0000-000000000001', '20000000-0000-0000-0000-000000000002', 'associate', 'active');

insert into public.inquiries (id, firm_id, full_name, email, preferred_contact, subject, message, consent_at, status, public_reference, consent_version, idempotency_key, submission_request_id)
values (
  '30000000-0000-0000-0000-000000000003',
  '00000000-0000-0000-0000-000000000001',
  'John Doe',
  'john@doe.com',
  'email',
  'Test Subject',
  'Test Message................',
  now(),
  'new',
  'INQ-1234567812345678',
  'test',
  gen_random_uuid(),
  gen_random_uuid()
);

-- Test conversion function
select set_config('request.jwt.claims', '{"sub": "10000000-0000-0000-0000-000000000001"}', true);
select set_config('role', 'authenticated', true);

select results_eq(
  $$ select count(*)::integer from public.intakes $$,
  $$ values (0::integer) $$,
  'intakes empty initially'
);

-- Call convert function
select lives_ok(
  $$ select public.convert_inquiry_to_intake('00000000-0000-0000-0000-000000000001'::uuid, '30000000-0000-0000-0000-000000000003'::uuid, '10000000-0000-0000-0000-000000000001'::uuid) $$,
  'convert_inquiry_to_intake succeeds'
);

select results_eq(
  $$ select count(*)::integer from public.intakes $$,
  $$ values (1::integer) $$,
  'intake created'
);

select results_eq(
  $$ select status from public.inquiries where id = '30000000-0000-0000-0000-000000000003'::uuid $$,
  $$ values ('reviewing'::public.inquiry_status) $$,
  'inquiry status updated'
);

-- Test RLS read/write access
select results_eq(
  $$ select count(*)::integer from public.intakes $$,
  $$ values (1::integer) $$,
  'Admin can see intake'
);

select lives_ok(
  $$ insert into public.contacts (id, firm_id, contact_type, display_name) values ('40000000-0000-0000-0000-000000000004'::uuid, '00000000-0000-0000-0000-000000000001'::uuid, 'person', 'Test Contact') $$,
  'Admin can create contact'
);

select lives_ok(
  $$ insert into public.intake_parties (firm_id, intake_id, contact_id, proposed_role) select '00000000-0000-0000-0000-000000000001'::uuid, id, '40000000-0000-0000-0000-000000000004'::uuid, 'Client' from public.intakes $$,
  'Admin can add intake party'
);

-- Switch to anon to verify RLS blocks
select set_config('role', 'anon', true);
select results_eq(
  $$ select count(*)::integer from public.intakes $$,
  $$ values (0::integer) $$,
  'Anon cannot see intakes'
);

select throws_ok(
  $$ insert into public.intakes (firm_id, intake_reference) values ('00000000-0000-0000-0000-000000000001'::uuid, 'INT-FAIL') $$,
  '42501',
  'new row violates row-level security policy for table "intakes"',
  'Anon cannot insert intakes'
);

select throws_ok(
  $$ insert into public.intake_parties (firm_id, intake_id, contact_id, proposed_role) values ('00000000-0000-0000-0000-000000000001'::uuid, '00000000-0000-0000-0000-000000000001'::uuid, '00000000-0000-0000-0000-000000000001'::uuid, 'Role') $$,
  '42501',
  'new row violates row-level security policy for table "intake_parties"',
  'Anon cannot insert intake parties'
);

select throws_ok(
  $$ update public.intakes set summary = 'hack' $$,
  '42501',
  'new row violates row-level security policy for table "intakes"',
  'Anon cannot update intakes'
);

select throws_ok(
  $$ delete from public.intakes $$,
  '42501',
  'new row violates row-level security policy for table "intakes"',
  'Anon cannot delete intakes'
);

select * from finish();
rollback;
