begin;

select plan(12);

-- Schema tests for deadlines (EPIC 020)
select has_table('public', 'deadlines', 'Table deadlines exists');
select has_table('public', 'deadline_revisions', 'Table deadline_revisions exists');
select has_table('public', 'events', 'Table events exists');

-- Schema tests for private vault (EPIC 022)
select has_table('public', 'document_folders', 'Table document_folders exists');
select has_table('public', 'document_access_events', 'Table document_access_events exists');
select has_column('public', 'documents', 'privilege_state', 'documents extended with privilege_state');
select has_column('public', 'documents', 'legal_hold_flag', 'documents extended with legal_hold_flag');

-- Schema tests for evidence (EPIC 024)
select has_table('public', 'evidence_items', 'Table evidence_items exists');
select has_table('public', 'evidence_custody_events', 'Table evidence_custody_events exists');

-- Setup test data
insert into public.firms (id, name, slug) values ('00000000-0000-0000-0000-000000000030', 'Phase 2A Firm', 'phase-2a-firm');
insert into auth.users (id, email) values ('10000000-0000-0000-0000-000000000030', 'lawyer_2a@test.com');
insert into public.firm_memberships (firm_id, user_id, role, status)
values ('00000000-0000-0000-0000-000000000030', '10000000-0000-0000-0000-000000000030', 'managing_partner', 'active');
insert into public.matters (id, firm_id, matter_number, title, status, created_by)
values ('20000000-0000-0000-0000-000000000030', '00000000-0000-0000-0000-000000000030', 'M-2026-002', 'Test Matter 2A', 'open', '10000000-0000-0000-0000-000000000030');

insert into public.deadlines (id, firm_id, matter_id, title, due_date)
values ('30000000-0000-0000-0000-000000000030', '00000000-0000-0000-0000-000000000030', '20000000-0000-0000-0000-000000000030', 'Initial Deadline', '2026-08-01 12:00:00+00');

-- Switch to authenticated user
select set_config('request.jwt.claims', '{"sub": "10000000-0000-0000-0000-000000000030"}', true);
select set_config('role', 'authenticated', true);

-- Test optimistic concurrency function for deadlines
-- First call should succeed (version 1)
select lives_ok(
  $$ select public.update_deadline_concurrently(
       '00000000-0000-0000-0000-000000000030', -- firm_id
       '30000000-0000-0000-0000-000000000030', -- deadline_id
       1, -- expected_version
       'Updated Deadline', -- title
       '2026-08-05 12:00:00+00', -- due_date
       'Judge granted extension', -- reason
       '10000000-0000-0000-0000-000000000030' -- actor
     ) $$,
  'Deadline updated successfully with correct version'
);

-- Check that revision event was created
select results_eq(
  $$ select reason from public.deadline_revisions where deadline_id = '30000000-0000-0000-0000-000000000030' $$,
  $$ values ('Judge granted extension'::text) $$,
  'Deadline revision successfully recorded'
);

-- Second call with stale version (version 1) should fail
select throws_ok(
  $$ select public.update_deadline_concurrently(
       '00000000-0000-0000-0000-000000000030',
       '30000000-0000-0000-0000-000000000030',
       1, -- stale version
       'Failed Update',
       '2026-08-10 12:00:00+00',
       'Another extension',
       '10000000-0000-0000-0000-000000000030'
     ) $$,
  'P0001',
  'Concurrent modification detected.',
  'Optimistic locking prevents stale deadline update'
);

select * from finish();
rollback;
