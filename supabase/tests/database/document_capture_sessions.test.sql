begin;

select plan(26);

select has_table('public', 'document_capture_sessions', 'document capture session table exists');
select has_function(
  'public',
  'start_document_capture_session',
  array['uuid','uuid','uuid','text','text','text','text','bigint','boolean'],
  'retry-safe capture authorization function exists'
);
select has_function(
  'public',
  'finalize_document_capture_session',
  array['uuid','text'],
  'idempotent capture finalization function exists'
);

insert into public.firms (id, name, slug)
values ('10000000-0000-0000-0000-00000000c101', 'Capture Test Firm', 'capture-test-firm');

insert into auth.users (id, email) values
  ('10000000-0000-0000-0000-00000000c102', 'capture.secretary@test.com'),
  ('10000000-0000-0000-0000-00000000c103', 'capture.outsider@test.com');

insert into public.firm_memberships (firm_id, user_id, role, status) values
  ('10000000-0000-0000-0000-00000000c101', '10000000-0000-0000-0000-00000000c102', 'legal_secretary', 'active'),
  ('10000000-0000-0000-0000-00000000c101', '10000000-0000-0000-0000-00000000c103', 'associate', 'active');

insert into public.matters (
  id, firm_id, matter_number, title, status, created_by
) values (
  '10000000-0000-0000-0000-00000000c104',
  '10000000-0000-0000-0000-00000000c101',
  'MAT-CAPTURE-001',
  'Synthetic assisted capture matter',
  'open',
  '10000000-0000-0000-0000-00000000c102'
);

insert into public.matter_memberships (firm_id, matter_id, user_id, access_level)
values (
  '10000000-0000-0000-0000-00000000c101',
  '10000000-0000-0000-0000-00000000c104',
  '10000000-0000-0000-0000-00000000c102',
  'contributor'
);

select set_config('role', 'authenticated', true);
select set_config(
  'request.jwt.claims',
  '{"sub":"10000000-0000-0000-0000-00000000c102","is_anonymous":false}',
  true
);

select throws_ok(
  $$ select * from public.start_document_capture_session(
    '10000000-0000-0000-0000-00000000c105',
    '10000000-0000-0000-0000-00000000c104',
    null,
    'Synthetic scan',
    'privileged',
    'scan.txt',
    'text/plain',
    12,
    false
  ) $$,
  '23514',
  null,
  'capture cannot start until the paper folder and matter number are confirmed'
);

select lives_ok(
  $$ select * from public.start_document_capture_session(
    '10000000-0000-0000-0000-00000000c105',
    '10000000-0000-0000-0000-00000000c104',
    null,
    'Synthetic scan',
    'privileged',
    'scan.txt',
    'text/plain',
    12,
    true
  ) $$,
  'authorized secretary can start a confirmed capture session'
);

select results_eq(
  $$ select status::text, file_name, classification,
            storage_path like '10000000-0000-0000-0000-00000000c101/10000000-0000-0000-0000-00000000c104/%/%/scan.txt'
     from public.document_capture_sessions
     where id = '10000000-0000-0000-0000-00000000c105' $$,
  $$ values ('authorized'::text, 'scan.txt'::text, 'privileged'::text, true) $$,
  'capture session binds the exact matter, classification and private storage path'
);

select lives_ok(
  $$ select * from public.start_document_capture_session(
    '10000000-0000-0000-0000-00000000c105',
    '10000000-0000-0000-0000-00000000c104',
    null,
    'Synthetic scan',
    'privileged',
    'scan.txt',
    'text/plain',
    12,
    true
  ) $$,
  'reusing the same retry key and metadata returns the same capture session'
);

select results_eq(
  $$ select count(*)::integer
     from public.document_capture_sessions
     where id = '10000000-0000-0000-0000-00000000c105' $$,
  $$ values (1::integer) $$,
  'retrying authorization does not create another session'
);

select throws_ok(
  $$ select * from public.start_document_capture_session(
    '10000000-0000-0000-0000-00000000c105',
    '10000000-0000-0000-0000-00000000c104',
    null,
    'Different title',
    'privileged',
    'scan.txt',
    'text/plain',
    12,
    true
  ) $$,
  '23514',
  null,
  'a retry key cannot be rebound to different scan metadata'
);

select throws_ok(
  $$ insert into public.document_capture_sessions (
       id, firm_id, actor_user_id, matter_id, document_id, version_id,
       title, classification, file_name, mime_type, size_bytes,
       storage_path, expires_at
     ) values (
       '10000000-0000-0000-0000-00000000c106',
       '10000000-0000-0000-0000-00000000c101',
       '10000000-0000-0000-0000-00000000c102',
       '10000000-0000-0000-0000-00000000c104',
       gen_random_uuid(), gen_random_uuid(),
       'Bypass', 'confidential', 'bypass.txt', 'text/plain', 5,
       'bypass/path', now() + interval '1 day'
     ) $$,
  '42501',
  null,
  'authenticated callers cannot bypass the capture session RPC'
);

select set_config('role', 'postgres', true);
insert into storage.objects (bucket_id, name, owner, metadata)
select
  'matter-documents',
  storage_path,
  '10000000-0000-0000-0000-00000000c102',
  '{"mimetype":"text/plain","size":12}'::jsonb
from public.document_capture_sessions
where id = '10000000-0000-0000-0000-00000000c105';

select set_config('role', 'authenticated', true);
select set_config(
  'request.jwt.claims',
  '{"sub":"10000000-0000-0000-0000-00000000c102","is_anonymous":false}',
  true
);

select lives_ok(
  $$ select * from public.finalize_document_capture_session(
    '10000000-0000-0000-0000-00000000c105',
    'aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa'
  ) $$,
  'authorized actor can finalize the verified private object'
);

select results_eq(
  $$ select classification
     from public.documents
     where id = (
       select document_id from public.document_capture_sessions
       where id = '10000000-0000-0000-0000-00000000c105'
     ) $$,
  $$ values ('privileged'::text) $$,
  'selected classification is assigned atomically at finalization'
);

select results_eq(
  $$ select status::text, (finalized_at is not null)
     from public.document_capture_sessions
     where id = '10000000-0000-0000-0000-00000000c105' $$,
  $$ values ('finalized'::text, true) $$,
  'capture session becomes finalized with a completion timestamp'
);

select results_eq(
  $$ select count(*)::integer
     from public.document_versions
     where id = (
       select version_id from public.document_capture_sessions
       where id = '10000000-0000-0000-0000-00000000c105'
     )
       and not (metadata ? 'capture_source')
       and not (metadata ? 'selected_classification') $$,
  $$ values (1::integer) $$,
  'capture provenance remains in the session and audit ledger without mutating version metadata'
);

-- The worker queue is intentionally private. Verify it through the test harness
-- role rather than granting office users visibility into scanner operations.
select set_config('role', 'postgres', true);
select results_eq(
  $$ select count(*)::integer
     from public.document_scan_jobs
     where version_id = (
       select version_id from public.document_capture_sessions
       where id = '10000000-0000-0000-0000-00000000c105'
     )
       and status = 'queued' $$,
  $$ values (1::integer) $$,
  'finalized capture remains quarantined in the malware scan queue'
);

select set_config('role', 'authenticated', true);
select set_config(
  'request.jwt.claims',
  '{"sub":"10000000-0000-0000-0000-00000000c102","is_anonymous":false}',
  true
);
select lives_ok(
  $$ select * from public.finalize_document_capture_session(
    '10000000-0000-0000-0000-00000000c105',
    'aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa'
  ) $$,
  'retrying finalization returns the already-created version'
);

select results_eq(
  $$ select count(*)::integer
     from public.documents
     where id = (
       select document_id from public.document_capture_sessions
       where id = '10000000-0000-0000-0000-00000000c105'
     ) $$,
  $$ values (1::integer) $$,
  'retrying finalization does not create another document'
);

select results_eq(
  $$ select count(*)::integer
     from public.document_versions
     where id = (
       select version_id from public.document_capture_sessions
       where id = '10000000-0000-0000-0000-00000000c105'
     ) $$,
  $$ values (1::integer) $$,
  'retrying finalization does not create another version'
);

select set_config('role', 'postgres', true);
select results_eq(
  $$ select count(*)::integer
     from public.audit_events
     where entity_table = 'document_capture_sessions'
       and entity_id = '10000000-0000-0000-0000-00000000c105'
       and event_type in ('document_capture.authorized', 'document_capture.finalized') $$,
  $$ values (2::integer) $$,
  'authorization and finalization emit named audit events exactly once'
);

select set_config('role', 'authenticated', true);
select set_config(
  'request.jwt.claims',
  '{"sub":"10000000-0000-0000-0000-00000000c103","is_anonymous":false}',
  true
);
select throws_ok(
  $$ select * from public.finalize_document_capture_session(
    '10000000-0000-0000-0000-00000000c105',
    'aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa'
  ) $$,
  '42501',
  null,
  'a firm member without matter access cannot finalize another user capture'
);

select set_config(
  'request.jwt.claims',
  '{"sub":"10000000-0000-0000-0000-00000000c102","is_anonymous":true}',
  true
);
select throws_ok(
  $$ select * from public.start_document_capture_session(
    '10000000-0000-0000-0000-00000000c107',
    '10000000-0000-0000-0000-00000000c104',
    null, 'Anonymous scan', 'confidential', 'anon.txt', 'text/plain', 5, true
  ) $$,
  '42501',
  null,
  'anonymous authenticated identities cannot start legal document capture'
);

select set_config('role', 'postgres', true);
select is(
  has_function_privilege(
    'anon',
    'public.start_document_capture_session(uuid,uuid,uuid,text,text,text,text,bigint,boolean)',
    'EXECUTE'
  ),
  false,
  'anonymous role cannot execute capture authorization'
);
select is(
  has_function_privilege(
    'authenticated',
    'public.start_document_capture_session(uuid,uuid,uuid,text,text,text,text,bigint,boolean)',
    'EXECUTE'
  ),
  true,
  'authenticated role can execute controlled capture authorization'
);
select is(
  has_function_privilege(
    'anon',
    'public.finalize_document_capture_session(uuid,text)',
    'EXECUTE'
  ),
  false,
  'anonymous role cannot execute capture finalization'
);
select is(
  has_function_privilege(
    'authenticated',
    'public.finalize_document_capture_session(uuid,text)',
    'EXECUTE'
  ),
  true,
  'authenticated role can execute controlled capture finalization'
);

select results_eq(
  $$ select count(*)::integer
     from pg_policies
     where schemaname = 'public'
       and tablename = 'document_capture_sessions'
       and policyname = 'require_permanent_user'
       and permissive = 'RESTRICTIVE'
       and cmd = 'ALL' $$,
  $$ values (1::integer) $$,
  'capture sessions retain the restrictive permanent-user guard'
);

select * from finish();
rollback;
