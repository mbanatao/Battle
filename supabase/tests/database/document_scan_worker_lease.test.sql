begin;

select plan(22);

select has_column('public', 'document_scan_jobs', 'claim_token', 'scan jobs carry a private claim token');
select has_column('public', 'document_scan_jobs', 'lease_expires_at', 'scan jobs carry a lease expiry');
select has_column('public', 'document_scan_jobs', 'report_sha256', 'scan jobs preserve a server-computed report hash');
select has_function(
  'public',
  'renew_document_scan_lease',
  array['uuid', 'uuid', 'text'],
  'workers can renew only their current lease'
);
select has_function(
  'public',
  'record_document_scan_result',
  array['uuid', 'uuid', 'text', 'text', 'boolean', 'text', 'text', 'jsonb'],
  'the leased scan-result contract exists'
);
select hasnt_function(
  'public',
  'record_document_scan_result',
  array['uuid', 'text', 'boolean', 'text', 'text', 'jsonb'],
  'the unleased scan-result contract is removed'
);
select is(
  has_function_privilege(
    'service_role',
    'public.record_document_scan_result(uuid,uuid,text,text,boolean,text,text,jsonb)',
    'EXECUTE'
  ),
  true,
  'only the service worker role receives the result RPC'
);
select is(
  has_function_privilege(
    'authenticated',
    'public.record_document_scan_result(uuid,uuid,text,text,boolean,text,text,jsonb)',
    'EXECUTE'
  ),
  false,
  'office users cannot submit scanner verdicts'
);

create temporary table scan_claim_tokens (
  label text primary key,
  token uuid not null
);
grant select on scan_claim_tokens to service_role;

insert into public.firms (id, name, slug)
values (
  '31000000-0000-0000-0000-00000000e001',
  'Leased Scanner Test Firm',
  'leased-scanner-test-firm'
);

insert into auth.users (id, email)
values (
  '31000000-0000-0000-0000-00000000e002',
  'leased-scanner@test.com'
);

insert into public.firm_memberships (firm_id, user_id, role, status)
values (
  '31000000-0000-0000-0000-00000000e001',
  '31000000-0000-0000-0000-00000000e002',
  'managing_partner',
  'active'
);

insert into public.matters (
  id, firm_id, matter_number, title, status, responsible_lawyer_id, created_by
) values (
  '31000000-0000-0000-0000-00000000e003',
  '31000000-0000-0000-0000-00000000e001',
  'MAT-LEASE-001',
  'Synthetic leased scanner matter',
  'open',
  '31000000-0000-0000-0000-00000000e002',
  '31000000-0000-0000-0000-00000000e002'
);

insert into public.documents (
  id, firm_id, matter_id, title, current_version, created_by
) values (
  '31000000-0000-0000-0000-00000000e004',
  '31000000-0000-0000-0000-00000000e001',
  '31000000-0000-0000-0000-00000000e003',
  'Synthetic leased scan evidence',
  1,
  '31000000-0000-0000-0000-00000000e002'
);

insert into public.document_versions (
  id, firm_id, document_id, matter_id, version_number, storage_path,
  file_name, mime_type, size_bytes, sha256, uploaded_by,
  malware_status, checksum_verification
) values (
  '31000000-0000-0000-0000-00000000e005',
  '31000000-0000-0000-0000-00000000e001',
  '31000000-0000-0000-0000-00000000e004',
  '31000000-0000-0000-0000-00000000e003',
  1,
  'lease-test/version-one/evidence.txt',
  'evidence.txt',
  'text/plain',
  20,
  'cccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccc',
  '31000000-0000-0000-0000-00000000e002',
  'pending',
  'verified'
);

select results_eq(
  $$ select status from public.document_scan_jobs
     where version_id = '31000000-0000-0000-0000-00000000e005' $$,
  $$ values ('queued'::text) $$,
  'the synthetic version enters quarantine automatically'
);

select set_config('role', 'service_role', true);
select set_config('request.jwt.claims', '{"role":"service_role"}', true);

select results_eq(
  $$ select attempt_count, claim_token is not null, lease_expires_at > now()
     from public.claim_document_scan_job('worker-a', 'clamav-private') $$,
  $$ values (1::integer, true, true) $$,
  'worker A receives the first short-lived lease'
);

select set_config('role', 'postgres', true);
insert into scan_claim_tokens (label, token)
select 'first', claim_token
from public.document_scan_jobs
where version_id = '31000000-0000-0000-0000-00000000e005';

select set_config('role', 'service_role', true);
select set_config('request.jwt.claims', '{"role":"service_role"}', true);

select throws_ok(
  $$ select public.record_document_scan_result(
       (select id from public.document_scan_jobs
        where version_id = '31000000-0000-0000-0000-00000000e005'),
       gen_random_uuid(),
       'worker-a',
       'error',
       false,
       null,
       'wrong token',
       '{}'::jsonb
     ) $$,
  '42501',
  null,
  'a random claim token cannot submit a result'
);

select throws_ok(
  $$ select public.renew_document_scan_lease(
       (select id from public.document_scan_jobs
        where version_id = '31000000-0000-0000-0000-00000000e005'),
       (select token from scan_claim_tokens where label = 'first'),
       'worker-b'
     ) $$,
  '42501',
  null,
  'another worker cannot renew the active lease'
);

select lives_ok(
  $$ select public.renew_document_scan_lease(
       (select id from public.document_scan_jobs
        where version_id = '31000000-0000-0000-0000-00000000e005'),
       (select token from scan_claim_tokens where label = 'first'),
       'worker-a'
     ) $$,
  'the current worker can renew its own lease'
);

select set_config('role', 'postgres', true);
update public.document_scan_jobs
set lease_expires_at = now() - interval '1 minute'
where version_id = '31000000-0000-0000-0000-00000000e005';

select set_config('role', 'service_role', true);
select set_config('request.jwt.claims', '{"role":"service_role"}', true);

select results_eq(
  $$ select attempt_count, worker_id, claim_token is distinct from
       (select token from scan_claim_tokens where label = 'first')
     from public.claim_document_scan_job('worker-b', 'clamav-private') $$,
  $$ values (2::integer, 'worker-b'::text, true) $$,
  'worker B safely reclaims the expired scan with a new token'
);

select set_config('role', 'postgres', true);
insert into scan_claim_tokens (label, token)
select 'second', claim_token
from public.document_scan_jobs
where version_id = '31000000-0000-0000-0000-00000000e005';

select results_eq(
  $$ select count(*)::integer
     from public.document_scan_events
     where version_id = '31000000-0000-0000-0000-00000000e005'
       and event_type = 'reclaimed'
       and worker_id = 'worker-b' $$,
  $$ values (1::integer) $$,
  'reclamation is preserved in the append-only event ledger'
);

select set_config('role', 'service_role', true);
select set_config('request.jwt.claims', '{"role":"service_role"}', true);

select throws_ok(
  $$ select public.record_document_scan_result(
       (select id from public.document_scan_jobs
        where version_id = '31000000-0000-0000-0000-00000000e005'),
       (select token from scan_claim_tokens where label = 'first'),
       'worker-a',
       'error',
       false,
       null,
       'stale worker result',
       '{}'::jsonb
     ) $$,
  '42501',
  null,
  'the stale worker cannot submit after reclamation'
);

select throws_ok(
  $$ select public.record_document_scan_result(
       (select id from public.document_scan_jobs
        where version_id = '31000000-0000-0000-0000-00000000e005'),
       (select token from scan_claim_tokens where label = 'second'),
       'worker-b',
       'infected',
       true,
       'clamav-job-001',
       null,
       '{"object_sha256":"cccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccc"}'::jsonb
     ) $$,
  '23514',
  null,
  'a verified verdict without engine evidence is rejected'
);

select throws_ok(
  $$ select public.record_document_scan_result(
       (select id from public.document_scan_jobs
        where version_id = '31000000-0000-0000-0000-00000000e005'),
       (select token from scan_claim_tokens where label = 'second'),
       'worker-b',
       'infected',
       true,
       'clamav-job-001',
       null,
       jsonb_build_object(
         'engine_name', 'ClamAV',
         'engine_version', '1.4.5',
         'definition_version', '27680',
         'object_sha256', repeat('d', 64),
         'scan_started_at', '2026-07-22T06:00:00Z',
         'scan_completed_at', '2026-07-22T06:00:01Z'
       )
     ) $$,
  '23514',
  null,
  'scanner evidence for different bytes is rejected'
);

select lives_ok(
  $$ select public.record_document_scan_result(
       (select id from public.document_scan_jobs
        where version_id = '31000000-0000-0000-0000-00000000e005'),
       (select token from scan_claim_tokens where label = 'second'),
       'worker-b',
       'infected',
       true,
       'clamav-job-001',
       null,
       jsonb_build_object(
         'engine_name', 'ClamAV',
         'engine_version', '1.4.5',
         'definition_version', '27680',
         'object_sha256', 'cccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccc',
         'scan_started_at', '2026-07-22T06:00:00Z',
         'scan_completed_at', '2026-07-22T06:00:01Z',
         'detection_name', 'Eicar-Signature'
       )
     ) $$,
  'the current worker can record a fully evidenced infected verdict'
);

select set_config('role', 'postgres', true);

select results_eq(
  $$ select job.status, version_record.malware_status,
            job.report_sha256 ~ '^[0-9a-f]{64}$'
     from public.document_scan_jobs job
     join public.document_versions version_record on version_record.id = job.version_id
     where job.version_id = '31000000-0000-0000-0000-00000000e005' $$,
  $$ values ('infected'::text, 'infected'::text, true) $$,
  'the infected verdict stays quarantined and receives a report hash'
);

select results_eq(
  $$ select
       job.report_sha256 = version_record.metadata ->> 'scan_report_sha256',
       job.report_sha256 = event_record.metadata ->> 'report_sha256',
       job.report_sha256 = audit_record.metadata ->> 'report_sha256'
     from public.document_scan_jobs job
     join public.document_versions version_record on version_record.id = job.version_id
     join public.document_scan_events event_record
       on event_record.job_id = job.id and event_record.event_type = 'infected'
     join public.audit_events audit_record
       on audit_record.entity_id = job.id and audit_record.event_type = 'document_scan.infected'
     where job.version_id = '31000000-0000-0000-0000-00000000e005' $$,
  $$ values (true, true, true) $$,
  'the same report hash is preserved across job, version, event and audit evidence'
);

select results_eq(
  $$ select claim_token is null, lease_expires_at is null
     from public.document_scan_jobs
     where version_id = '31000000-0000-0000-0000-00000000e005' $$,
  $$ values (true, true) $$,
  'terminal completion clears the reusable lease credentials'
);

select * from finish();
rollback;
