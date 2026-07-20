begin;

select plan(12);

-- Schema tests for engagements (EPIC 013)
select has_table('public', 'engagements', 'Table engagements exists');
select has_table('public', 'intake_conversions', 'Table intake_conversions exists');
select has_column('public', 'matters', 'client_contact_id', 'matters extended with client_contact_id');

-- Schema tests for matter workspace (EPIC 014)
select has_table('public', 'matter_notes', 'Table matter_notes exists');
select has_table('public', 'matter_chronology_events', 'Table matter_chronology_events exists');

-- Schema tests for tasks concurrency (EPIC 015)
select has_column('public', 'tasks', 'row_version', 'tasks extended with row_version');
select has_table('public', 'task_dependencies', 'Table task_dependencies exists');
select has_table('public', 'task_status_events', 'Table task_status_events exists');

-- Setup test data
insert into public.firms (id, name, slug) values ('00000000-0000-0000-0000-000000000020', 'Phase 1B Firm', 'phase-1b-firm');

insert into auth.users (id, email) values ('10000000-0000-0000-0000-000000000020', 'lawyer_1b@test.com');
insert into public.firm_memberships (firm_id, user_id, role, status)
values ('00000000-0000-0000-0000-000000000020', '10000000-0000-0000-0000-000000000020', 'managing_partner', 'active');

insert into public.matters (id, firm_id, matter_number, title, status, created_by)
values ('20000000-0000-0000-0000-000000000020', '00000000-0000-0000-0000-000000000020', 'M-2026-001', 'Test Matter 1B', 'open', '10000000-0000-0000-0000-000000000020');

insert into public.tasks (id, firm_id, matter_id, title, status)
values ('30000000-0000-0000-0000-000000000020', '00000000-0000-0000-0000-000000000020', '20000000-0000-0000-0000-000000000020', 'Test Task 1B', 'open');

-- Switch to authenticated user
select set_config('request.jwt.claims', '{"sub": "10000000-0000-0000-0000-000000000020"}', true);
select set_config('role', 'authenticated', true);

-- Test optimistic concurrency function
-- First call should succeed (version 1)
select lives_ok(
  $$ select public.update_task_concurrently(
       '00000000-0000-0000-0000-000000000020', -- firm_id
       '30000000-0000-0000-0000-000000000020', -- task_id
       1, -- expected_version
       'Updated Task Title', -- title
       'Description', -- description
       'in_progress'::public.task_status, -- status
       'normal'::public.task_priority, -- priority
       null, -- assigned_to
       null, -- due_at
       '10000000-0000-0000-0000-000000000020' -- actor
     ) $$,
  'Task updated successfully with correct version'
);

-- Check that row_version incremented
select results_eq(
  $$ select row_version from public.tasks where id = '30000000-0000-0000-0000-000000000020' $$,
  $$ values (2::bigint) $$,
  'Task row_version is incremented to 2'
);

-- Check that status event was created
select results_eq(
  $$ select new_status from public.task_status_events where task_id = '30000000-0000-0000-0000-000000000020' $$,
  $$ values ('in_progress'::public.task_status) $$,
  'Task status event recorded in_progress'
);

-- Second call with stale version (version 1) should fail
select throws_ok(
  $$ select public.update_task_concurrently(
       '00000000-0000-0000-0000-000000000020',
       '30000000-0000-0000-0000-000000000020',
       1, -- stale version
       'Failed Update',
       '',
       'completed'::public.task_status,
       'normal'::public.task_priority,
       null,
       null,
       '10000000-0000-0000-0000-000000000020'
     ) $$,
  'P0001',
  'Concurrent modification detected. Task has been modified by another user. Please refresh and try again.',
  'Optimistic locking prevents stale update'
);

select * from finish();
rollback;
