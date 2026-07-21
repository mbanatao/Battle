begin;

select plan(11);

-- Schema tests
select has_table('public', 'consultations', 'Table consultations exists');
select col_is_pk('public', 'consultations', 'id', 'consultations has primary key');
select has_fk('public', 'consultations', 'Table consultations has foreign keys');
select col_not_null('public', 'consultations', 'scheduled_start', 'consultations scheduled_start is not null');

-- Setup test data
insert into public.firms (id, name, slug) values ('00000000-0000-0000-0000-000000000010', 'Test Firm D', 'test-firm-d');

insert into auth.users (id, email) values ('10000000-0000-0000-0000-000000000010', 'lawyer1@test.com');
insert into auth.users (id, email) values ('20000000-0000-0000-0000-000000000010', 'secretary2@test.com');

insert into public.firm_memberships (firm_id, user_id, role, status)
values ('00000000-0000-0000-0000-000000000010', '10000000-0000-0000-0000-000000000010', 'managing_partner', 'active');

insert into public.firm_memberships (firm_id, user_id, role, status)
values ('00000000-0000-0000-0000-000000000010', '20000000-0000-0000-0000-000000000010', 'legal_secretary', 'active');

-- Inquiries
insert into public.inquiries (id, firm_id, full_name, email, preferred_contact, subject, message, consent_at, status, public_reference, consent_version, idempotency_key, submission_request_id)
values (
  '30000000-0000-0000-0000-000000000010', '00000000-0000-0000-0000-000000000010', 'Jane Doe', 'jane@test.com', 'email', 'Test', 'Consultation test message with enough detail.', now(), 'reviewing', 'INQ-1234567812345680', 'v1', gen_random_uuid(), gen_random_uuid()
), (
  '40000000-0000-0000-0000-000000000010', '00000000-0000-0000-0000-000000000010', 'John Doe', 'john@test.com', 'email', 'Test2', 'Second consultation message with enough detail.', now(), 'reviewing', 'INQ-1234567812345681', 'v1', gen_random_uuid(), gen_random_uuid()
);

-- Intakes. INT-3 and INT-4 carry status 'cleared' but are NOT actually cleared
-- by a lawyer decision, to prove the gate keys off the decision, not the status.
insert into public.intakes (id, firm_id, inquiry_id, intake_reference, status)
values (
  '50000000-0000-0000-0000-000000000010', '00000000-0000-0000-0000-000000000010', '30000000-0000-0000-0000-000000000010', 'INT-1', 'cleared'
), (
  '60000000-0000-0000-0000-000000000010', '00000000-0000-0000-0000-000000000010', '40000000-0000-0000-0000-000000000010', 'INT-2', 'cleared'
), (
  '70000000-0000-0000-0000-000000000010', '00000000-0000-0000-0000-000000000010', null, 'INT-3', 'cleared'
), (
  '80000000-0000-0000-0000-000000000010', '00000000-0000-0000-0000-000000000010', null, 'INT-4', 'cleared'
);

-- Conflict checks (needed for decision foreign keys)
insert into public.conflict_checks (id, firm_id, intake_id, status)
values
  ('51000000-0000-0000-0000-000000000010', '00000000-0000-0000-0000-000000000010', '50000000-0000-0000-0000-000000000010', 'completed'),
  ('61000000-0000-0000-0000-000000000010', '00000000-0000-0000-0000-000000000010', '60000000-0000-0000-0000-000000000010', 'completed'),
  ('81000000-0000-0000-0000-000000000010', '00000000-0000-0000-0000-000000000010', '80000000-0000-0000-0000-000000000010', 'completed');

-- Lawyer records clear decisions for INT-1 and INT-2, and a non-clearing
-- request_info decision for INT-4.
select set_config('request.jwt.claims', '{"sub": "10000000-0000-0000-0000-000000000010"}', true);
select set_config('role', 'authenticated', true);

insert into public.conflict_decisions (firm_id, intake_id, check_id, disposition, lawyer_id)
values
  ('00000000-0000-0000-0000-000000000010', '50000000-0000-0000-0000-000000000010', '51000000-0000-0000-0000-000000000010', 'clear', '10000000-0000-0000-0000-000000000010'),
  ('00000000-0000-0000-0000-000000000010', '60000000-0000-0000-0000-000000000010', '61000000-0000-0000-0000-000000000010', 'clear', '10000000-0000-0000-0000-000000000010'),
  ('00000000-0000-0000-0000-000000000010', '80000000-0000-0000-0000-000000000010', '81000000-0000-0000-0000-000000000010', 'request_info', '10000000-0000-0000-0000-000000000010');

-- Scheduling is performed by the secretary.
select set_config('request.jwt.claims', '{"sub": "20000000-0000-0000-0000-000000000010"}', true);

-- Insert first consultation for a cleared intake (should succeed)
select lives_ok(
  $$ insert into public.consultations (firm_id, intake_id, scheduled_start, duration_minutes, assigned_lawyer_id, location)
     values ('00000000-0000-0000-0000-000000000010', '50000000-0000-0000-0000-000000000010', '2026-08-01 10:00:00+00', 60, '10000000-0000-0000-0000-000000000010', 'Office') $$,
  'Can schedule first consultation for a cleared intake'
);

-- Insert overlapping consultation for another cleared intake (should fail on double-booking)
select throws_ok(
  $$ insert into public.consultations (firm_id, intake_id, scheduled_start, duration_minutes, assigned_lawyer_id, location)
     values ('00000000-0000-0000-0000-000000000010', '60000000-0000-0000-0000-000000000010', '2026-08-01 10:30:00+00', 60, '10000000-0000-0000-0000-000000000010', 'Office') $$,
  'P0001',
  'Double booking detected. The assigned lawyer is already booked for this time slot.',
  'Double booking is prevented by trigger'
);

-- Insert non-overlapping consultation (should succeed)
select lives_ok(
  $$ insert into public.consultations (firm_id, intake_id, scheduled_start, duration_minutes, assigned_lawyer_id, location)
     values ('00000000-0000-0000-0000-000000000010', '60000000-0000-0000-0000-000000000010', '2026-08-01 11:30:00+00', 60, '10000000-0000-0000-0000-000000000010', 'Office') $$,
  'Can schedule non-overlapping consultation'
);

-- Scheduling is blocked for an intake with no clear decision, even if its
-- status column reads 'cleared'.
select throws_ok(
  $$ insert into public.consultations (firm_id, intake_id, scheduled_start, duration_minutes, assigned_lawyer_id, location)
     values ('00000000-0000-0000-0000-000000000010', '70000000-0000-0000-0000-000000000010', '2026-08-02 09:00:00+00', 60, '10000000-0000-0000-0000-000000000010', 'Office') $$,
  '23514', NULL,
  'Scheduling is blocked without a recorded clear decision'
);

-- A non-clearing request_info decision does not permit scheduling.
select throws_ok(
  $$ insert into public.consultations (firm_id, intake_id, scheduled_start, duration_minutes, assigned_lawyer_id, location)
     values ('00000000-0000-0000-0000-000000000010', '80000000-0000-0000-0000-000000000010', '2026-08-02 10:00:00+00', 60, '10000000-0000-0000-0000-000000000010', 'Office') $$,
  '23514', NULL,
  'A request_info decision does not clear the intake for scheduling'
);

-- Switch to anon
select set_config('role', 'anon', true);

select throws_ok(
  $$ select * from public.consultations $$,
  '42501',
  'permission denied for table consultations',
  'Anon cannot read consultations'
);

select throws_ok(
  $$ update public.consultations set status = 'completed' $$,
  '42501',
  'permission denied for table consultations',
  'Anon cannot update consultations'
);

select * from finish();
rollback;
