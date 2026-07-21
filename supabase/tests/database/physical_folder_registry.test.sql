begin;

select plan(23);

select has_table('public', 'physical_folders', 'physical folder registry exists');
select has_table('public', 'physical_folder_movements', 'append-only movement ledger exists');
select has_function(
  'public',
  'register_physical_folder',
  array['uuid','text','integer','text','text','text','text'],
  'controlled folder registration function exists'
);
select has_function(
  'public',
  'record_physical_folder_movement',
  array['uuid','text','text','text','text','text','uuid','timestamp with time zone','text'],
  'controlled folder movement function exists'
);

insert into public.firms (id, name, slug)
values ('10000000-0000-0000-0000-00000000f001', 'Folder Test Firm', 'folder-test-firm');

insert into auth.users (id, email) values
  ('10000000-0000-0000-0000-00000000f002', 'folder.secretary@test.com'),
  ('10000000-0000-0000-0000-00000000f003', 'folder.outsider@test.com');

insert into public.firm_memberships (firm_id, user_id, role, status) values
  ('10000000-0000-0000-0000-00000000f001', '10000000-0000-0000-0000-00000000f002', 'legal_secretary', 'active'),
  ('10000000-0000-0000-0000-00000000f001', '10000000-0000-0000-0000-00000000f003', 'associate', 'active');

insert into public.matters (
  id, firm_id, matter_number, title, status, created_by
) values (
  '10000000-0000-0000-0000-00000000f004',
  '10000000-0000-0000-0000-00000000f001',
  'MAT-FOLDER-001',
  'Synthetic physical folder matter',
  'open',
  '10000000-0000-0000-0000-00000000f002'
);

insert into public.matter_memberships (firm_id, matter_id, user_id, access_level)
values (
  '10000000-0000-0000-0000-00000000f001',
  '10000000-0000-0000-0000-00000000f004',
  '10000000-0000-0000-0000-00000000f002',
  'contributor'
);

select set_config('role', 'authenticated', true);
select set_config(
  'request.jwt.claims',
  '{"sub":"10000000-0000-0000-0000-00000000f002","is_anonymous":false}',
  true
);

select lives_ok(
  $$ select public.register_physical_folder(
    '10000000-0000-0000-0000-00000000f004',
    'MAT-FOLDER-001-V1',
    1,
    'Cabinet A',
    'Drawer 2',
    'Shelf 1',
    'Synthetic registration'
  ) $$,
  'authorized secretary can register an accessible matter folder'
);

select results_eq(
  $$ select folder_code, status::text, cabinet, drawer, shelf, row_version
     from public.physical_folders
     where folder_code = 'MAT-FOLDER-001-V1' $$,
  $$ values ('MAT-FOLDER-001-V1'::text, 'in_storage'::text, 'Cabinet A'::text, 'Drawer 2'::text, 'Shelf 1'::text, 1::bigint) $$,
  'registration creates the current physical location and initial state'
);

select results_eq(
  $$ select action::text, to_status::text
     from public.physical_folder_movements
     where folder_id = (select id from public.physical_folders where folder_code = 'MAT-FOLDER-001-V1') $$,
  $$ values ('registered'::text, 'in_storage'::text) $$,
  'registration creates the first movement event'
);

select throws_ok(
  $$ insert into public.physical_folders (
       firm_id, matter_id, folder_code, volume_number, cabinet, created_by, updated_by
     ) values (
       '10000000-0000-0000-0000-00000000f001',
       '10000000-0000-0000-0000-00000000f004',
       'DIRECT-WRITE',
       2,
       'Cabinet Z',
       '10000000-0000-0000-0000-00000000f002',
       '10000000-0000-0000-0000-00000000f002'
     ) $$,
  '42501',
  null,
  'authenticated users cannot bypass the controlled registration function'
);

select lives_ok(
  $$ select * from public.record_physical_folder_movement(
    (select id from public.physical_folders where folder_code = 'MAT-FOLDER-001-V1'),
    'checked_out',
    null, null, null,
    'Atty. Synthetic',
    null,
    now() + interval '1 day',
    'For hearing preparation'
  ) $$,
  'an in-storage folder can be checked out with a holder and return time'
);

select results_eq(
  $$ select status::text, current_holder_name, (expected_return_at is not null), row_version
     from public.physical_folders
     where folder_code = 'MAT-FOLDER-001-V1' $$,
  $$ values ('checked_out'::text, 'Atty. Synthetic'::text, true, 2::bigint) $$,
  'checkout updates holder, expected return and optimistic version'
);

select throws_ok(
  $$ select * from public.record_physical_folder_movement(
    (select id from public.physical_folders where folder_code = 'MAT-FOLDER-001-V1'),
    'checked_out', null, null, null, 'Another Holder', null, now() + interval '2 days', null
  ) $$,
  '23514',
  null,
  'a checked-out folder cannot be checked out twice'
);

select lives_ok(
  $$ select * from public.record_physical_folder_movement(
    (select id from public.physical_folders where folder_code = 'MAT-FOLDER-001-V1'),
    'returned',
    'Cabinet B', 'Drawer 1', null, null, null, null,
    'Returned and re-shelved'
  ) $$,
  'a checked-out folder can be returned to an updated location'
);

select results_eq(
  $$ select status::text, cabinet, drawer, current_holder_name, expected_return_at
     from public.physical_folders
     where folder_code = 'MAT-FOLDER-001-V1' $$,
  $$ values ('in_storage'::text, 'Cabinet B'::text, 'Drawer 1'::text, null::text, null::timestamptz) $$,
  'return clears checkout identity while preserving the new home location'
);

select lives_ok(
  $$ select * from public.record_physical_folder_movement(
    (select id from public.physical_folders where folder_code = 'MAT-FOLDER-001-V1'),
    'marked_missing', null, null, null, null, null, null, 'Not found during cabinet check'
  ) $$,
  'an in-storage folder can be marked missing'
);

select lives_ok(
  $$ select * from public.record_physical_folder_movement(
    (select id from public.physical_folders where folder_code = 'MAT-FOLDER-001-V1'),
    'found', 'Cabinet C', 'Drawer 4', null, null, null, null, 'Recovered and refiled'
  ) $$,
  'a missing folder can be found and returned to storage'
);

select lives_ok(
  $$ select * from public.record_physical_folder_movement(
    (select id from public.physical_folders where folder_code = 'MAT-FOLDER-001-V1'),
    'archived', null, null, null, null, null, null, 'Matter file archived'
  ) $$,
  'an in-storage folder can be archived'
);

select throws_ok(
  $$ select * from public.record_physical_folder_movement(
    (select id from public.physical_folders where folder_code = 'MAT-FOLDER-001-V1'),
    'relocated', 'Cabinet D', null, null, null, null, null, null
  ) $$,
  '23514',
  null,
  'an archived folder is terminal'
);

select results_eq(
  $$ select count(*)::integer
     from public.physical_folder_movements
     where folder_id = (select id from public.physical_folders where folder_code = 'MAT-FOLDER-001-V1') $$,
  $$ values (6::integer) $$,
  'every successful state change is preserved in the movement ledger'
);

-- Audit rows intentionally are not visible to the secretary role. Verify their
-- persistence with the test harness role rather than weakening audit RLS.
select set_config('role', 'postgres', true);
select results_eq(
  $$ select count(*)::integer
     from public.audit_events
     where entity_table = 'physical_folders'
       and entity_id = (select id from public.physical_folders where folder_code = 'MAT-FOLDER-001-V1')
       and event_type like 'physical_folder.%' $$,
  $$ values (6::integer) $$,
  'every successful state change emits a named audit event'
);

select set_config('role', 'authenticated', true);
select set_config('request.jwt.claims', '{"sub":"10000000-0000-0000-0000-00000000f003","is_anonymous":false}', true);
select throws_ok(
  $$ select * from public.record_physical_folder_movement(
    (select id from public.physical_folders where folder_code = 'MAT-FOLDER-001-V1'),
    'marked_missing', null, null, null, null, null, null, null
  ) $$,
  '42501',
  null,
  'a firm member without matter access cannot operate the folder'
);

select set_config('request.jwt.claims', '{"sub":"10000000-0000-0000-0000-00000000f002","is_anonymous":true}', true);
select throws_ok(
  $$ select public.register_physical_folder(
    '10000000-0000-0000-0000-00000000f004',
    'ANON-FOLDER', 2, 'Cabinet A', null, null, null
  ) $$,
  '42501',
  null,
  'anonymous authenticated identities cannot register legal folders'
);

select set_config('role', 'postgres', true);
select throws_ok(
  $$ update public.physical_folder_movements set note = 'rewritten' $$,
  '23514',
  null,
  'movement history remains append-only even for elevated database paths'
);

select results_eq(
  $$ select count(*)::integer
     from pg_policies
     where schemaname = 'public'
       and tablename in ('physical_folders', 'physical_folder_movements')
       and policyname = 'require_permanent_user'
       and permissive = 'RESTRICTIVE'
       and cmd = 'ALL' $$,
  $$ values (2::integer) $$,
  'both internal tables retain the permanent-user guard'
);

select * from finish();
rollback;
