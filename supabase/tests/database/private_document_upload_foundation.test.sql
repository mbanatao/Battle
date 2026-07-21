begin;

select plan(9);

select has_function(
  'public',
  'finalize_document_upload',
  array['uuid','uuid','uuid','text','text','text','bigint','text','text','uuid'],
  'finalize_document_upload exists with the expected contract'
);

insert into public.firms (id, name, slug)
values ('10000000-0000-0000-0000-00000000d001', 'Document Test Firm', 'document-test-firm');

insert into auth.users (id, email)
values ('10000000-0000-0000-0000-00000000d002', 'document-partner@test.com');

insert into public.firm_memberships (firm_id, user_id, role, status)
values (
  '10000000-0000-0000-0000-00000000d001',
  '10000000-0000-0000-0000-00000000d002',
  'managing_partner',
  'active'
);

insert into public.matters (
  id,
  firm_id,
  matter_number,
  title,
  status,
  responsible_lawyer_id,
  created_by
) values (
  '10000000-0000-0000-0000-00000000d003',
  '10000000-0000-0000-0000-00000000d001',
  'MAT-DOC-001',
  'Synthetic document upload matter',
  'open',
  '10000000-0000-0000-0000-00000000d002',
  '10000000-0000-0000-0000-00000000d002'
);

insert into storage.objects (bucket_id, name, owner, metadata)
values (
  'matter-documents',
  '10000000-0000-0000-0000-00000000d001/10000000-0000-0000-0000-00000000d003/10000000-0000-0000-0000-00000000d004/10000000-0000-0000-0000-00000000d005/evidence.pdf',
  '10000000-0000-0000-0000-00000000d002',
  '{"mimetype":"application/pdf","size":12}'::jsonb
);

select set_config('role', 'authenticated', true);
select set_config(
  'request.jwt.claims',
  '{"sub":"10000000-0000-0000-0000-00000000d002","is_anonymous":false}',
  true
);

select lives_ok(
  $$ select * from public.finalize_document_upload(
    '10000000-0000-0000-0000-00000000d003',
    '10000000-0000-0000-0000-00000000d004',
    '10000000-0000-0000-0000-00000000d005',
    'Synthetic Evidence',
    'evidence.pdf',
    'application/pdf',
    12,
    '10000000-0000-0000-0000-00000000d001/10000000-0000-0000-0000-00000000d003/10000000-0000-0000-0000-00000000d004/10000000-0000-0000-0000-00000000d005/evidence.pdf',
    'aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa',
    null
  ) $$,
  'Authorized matter contributor can atomically finalize an uploaded object'
);

select results_eq(
  $$ select title, current_version
     from public.documents
     where id = '10000000-0000-0000-0000-00000000d004' $$,
  $$ values ('Synthetic Evidence'::text, 1::integer) $$,
  'Document metadata is created at version one'
);

select results_eq(
  $$ select version_number, malware_status, checksum_verification
     from public.document_versions
     where id = '10000000-0000-0000-0000-00000000d005' $$,
  $$ values (1::integer, 'pending'::text, 'verified'::text) $$,
  'Version is integrity-verified but remains scan-gated'
);

select results_eq(
  $$ select sha256
     from public.document_versions
     where id = '10000000-0000-0000-0000-00000000d005' $$,
  $$ values ('aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa'::text) $$,
  'The verified SHA-256 is preserved'
);

select results_eq(
  $$ select count(*)::integer
     from public.audit_events
     where event_type = 'document_version.created'
       and entity_id = '10000000-0000-0000-0000-00000000d005' $$,
  $$ values (1::integer) $$,
  'Document version creation emits a named audit event'
);

select throws_ok(
  $$ select * from public.finalize_document_upload(
    '10000000-0000-0000-0000-00000000d003',
    '10000000-0000-0000-0000-00000000d006',
    '10000000-0000-0000-0000-00000000d007',
    'Wrong Path',
    'wrong.pdf',
    'application/pdf',
    12,
    '10000000-0000-0000-0000-00000000d001/not-the-matter/10000000-0000-0000-0000-00000000d006/10000000-0000-0000-0000-00000000d007/wrong.pdf',
    'bbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbb',
    null
  ) $$,
  '23514',
  null,
  'A caller cannot finalize a path outside the authorized matter identity'
);

select set_config('request.jwt.claims', '{"is_anonymous":true}', true);
select throws_ok(
  $$ select * from public.finalize_document_upload(
    '10000000-0000-0000-0000-00000000d003',
    '10000000-0000-0000-0000-00000000d006',
    '10000000-0000-0000-0000-00000000d007',
    'Anonymous Attempt',
    'anonymous.pdf',
    'application/pdf',
    12,
    '10000000-0000-0000-0000-00000000d001/10000000-0000-0000-0000-00000000d003/10000000-0000-0000-0000-00000000d006/10000000-0000-0000-0000-00000000d007/anonymous.pdf',
    'cccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccc',
    null
  ) $$,
  '42501',
  null,
  'Anonymous authenticated sessions cannot finalize legal documents'
);

select set_config('role', 'postgres', true);
select results_eq(
  $$ select count(*)::integer
     from public.document_versions
     where malware_status = 'pending'
       and checksum_verification = 'verified'
       and id = '10000000-0000-0000-0000-00000000d005' $$,
  $$ values (1::integer) $$,
  'The stored version remains unavailable pending a real scan result'
);

select * from finish();
rollback;
