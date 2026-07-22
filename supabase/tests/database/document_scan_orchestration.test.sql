begin;

select plan(25);

select has_table('public', 'document_scan_jobs', 'document_scan_jobs exists');
select has_table('public', 'document_scan_events', 'document_scan_events exists');
select has_function(
  'public',
  'claim_document_scan_job',
  array['text', 'text'],
  'claim_document_scan_job exposes the worker contract'
);
select has_function(
  'public',
  'record_document_scan_result',
  array['uuid', 'uuid', 'text', 'text', 'boolean', 'text', 'text', 'jsonb'],
  'record_document_scan_result exposes the leased verified-result contract'
);
select has_function(
  'public',
  'retry_document_scan_job',
  array['uuid'],
  'retry_document_scan_job exposes the controlled retry contract'
);

select ok(
  public.document_scan_transition_allowed('queued', 'scanning'),
  'queued -> scanning is allowed'
);
select ok(
  not public.document_scan_transition_allowed('clean', 'queued'),
  'a clean verdict is terminal'
);

insert into public.firms (id, name, slug)
values (
  '30000000-0000-0000-0000-00000000e001',
  'Document Scan Test Firm',
  'document-scan-test-firm'
);

insert into auth.users (id, email)
values (
  '30000000-0000-0000-0000-00000000e002',
  'document-scanner@test.com'
);

insert into public.firm_memberships (firm_id, user_id, role, status)
values (
  '30000000-0000-0000-0000-00000000e001',
  '30000000-0000-0000-0000-00000000e002',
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
  '30000000-0000-0000-0000-00000000e003',
  '30000000-0000-0000-0000-00000000e001',
  'MAT-SCAN-001',
  'Synthetic document scan matter',
  'open',
  '30000000-0000-0000-0000-00000000e002',
  '30000000-0000-0000-0000-00000000e002'
);

insert into public.documents (
  id,
  firm_id,
  matter_id,
  title,
  current_version,
  created_by
) values (
  '30000000-0000-0000-0000-00000000e004',
  '30000000-0000-0000-0000-00000000e001',
  '30000000-0000-0000-0000-00000000e003',
  'Synthetic scanned evidence',
  2,
  '30000000-0000-0000-0000-00000000e002'
);

insert into public.document_versions (
  id,
  firm_id,
  document_id,
  matter_id,
  version_number,
  storage_path,
  file_name,
  mime_type,
  size_bytes,
  sha256,
  uploaded_by,
  malware_status,
  checksum_verification
) values (
  '30000000-0000-0000-0000-00000000e005',
  '30000000-0000-0000-0000-00000000e001',
  '30000000-0000-0000-0000-00000000e004',
  '30000000-0000-0000-0000-00000000e003',
  1,
  'scan-test/version-one/evidence.pdf',
  'evidence.pdf',
  'application/pdf',
  12,
  'aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa',
  '30000000-0000-0000-0000-00000000e002',
  'pending',
  'verified'
);

select results_eq(
  $$ select status, attempt_count
     from public.document_scan_jobs
     where version_id = '30000000-0000-0000-0000-00000000e005' $$,
  $$ values ('queued'::text, 0::integer) $$,
  'An integrity-verified version is automatically queued'
);

select results_eq(
  $$ select event_type
     from public.document_scan_events
     where version_id = '30000000-0000-0000-0000-00000000e005'
     order by created_at, id $$,
  $$ values ('queued'::text) $$,
  'Queue creation is written to the append-only event ledger'
);

select results_eq(
  $$ select count(*)::integer
     from public.audit_events
     where event_type = 'document_scan.queued'
       and metadata ->> 'version_id' = '30000000-0000-0000-0000-00000000e005' $$,
  $$ values (1::integer) $$,
  'Queue creation emits a named audit event'
);

select set_config('role', 'authenticated', true);
select set_config(
  'request.jwt.claims',
  '{"sub":"30000000-0000-0000-0000-00000000e002","role":"authenticated","is_anonymous":false}',
  true
);

select throws_ok(
  $$ select * from public.claim_document_scan_job('office-browser', 'not-a-worker') $$,
  '42501',
  null,
  'An office session cannot claim malware scan work'
);

select set_config('role', 'service_role', true);
select set_config('request.jwt.claims', '{"role":"service_role"}', true);

select results_eq(
  $$ select version_id, attempt_count, claim_token is not null, lease_expires_at > now()
     from public.claim_document_scan_job('worker-01', 'private-scanner') $$,
  $$ values ('30000000-0000-0000-0000-00000000e005'::uuid, 1::integer, true, true) $$,
  'The service worker atomically claims the oldest queued version with a lease token'
);

select set_config('role', 'postgres', true);
select results_eq(
  $$ select status, provider, worker_id, attempt_count
     from public.document_scan_jobs
     where version_id = '30000000-0000-0000-0000-00000000e005' $$,
  $$ values ('scanning'::text, 'private-scanner'::text, 'worker-01'::text, 1::integer) $$,
  'Claiming records worker identity and moves the job to scanning'
);

select results_eq(
  $$ select malware_status
     from public.document_versions
     where id = '30000000-0000-0000-0000-00000000e005' $$,
  $$ values ('pending'::text) $$,
  'The document remains quarantined while scanning'
);

select set_config('role', 'service_role', true);
select set_config('request.jwt.claims', '{"role":"service_role"}', true);

select throws_ok(
  $$ select public.record_document_scan_result(
       (select id from public.document_scan_jobs
        where version_id = '30000000-0000-0000-0000-00000000e005'),
       (select claim_token from public.document_scan_jobs
        where version_id = '30000000-0000-0000-0000-00000000e005'),
       'worker-01',
       'clean',
       false,
       'provider-clean-001',
       null,
       '{}'::jsonb
     ) $$,
  '23514',
  null,
  'A clean verdict without verified provider evidence is rejected'
);

select lives_ok(
  $$ select public.record_document_scan_result(
       (select id from public.document_scan_jobs
        where version_id = '30000000-0000-0000-0000-00000000e005'),
       (select claim_token from public.document_scan_jobs
        where version_id = '30000000-0000-0000-0000-00000000e005'),
       'worker-01',
       'clean',
       true,
       'provider-clean-001',
       null,
       jsonb_build_object(
         'engine_name', 'ClamAV',
         'engine_version', '1.4.5',
         'definition_version', '27680',
         'object_sha256', 'aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa',
         'scan_started_at', '2026-07-22T06:00:00Z',
         'scan_completed_at', '2026-07-22T06:00:01Z'
       )
     ) $$,
  'A verified clean result is accepted atomically'
);

select set_config('role', 'postgres', true);
select results_eq(
  $$ select job.status, version_record.malware_status, job.provider_job_id,
            job.report_sha256 ~ '^[0-9a-f]{64}$'
     from public.document_scan_jobs job
     join public.document_versions version_record on version_record.id = job.version_id
     where job.version_id = '30000000-0000-0000-0000-00000000e005' $$,
  $$ values ('clean'::text, 'clean'::text, 'provider-clean-001'::text, true) $$,
  'The job and document version receive the same terminal clean verdict and report hash'
);

select results_eq(
  $$ select
       (select count(*)::integer from public.document_scan_events
        where version_id = '30000000-0000-0000-0000-00000000e005'
          and event_type = 'clean'),
       (select count(*)::integer from public.audit_events
        where event_type = 'document_scan.clean'
          and metadata ->> 'version_id' = '30000000-0000-0000-0000-00000000e005') $$,
  $$ values (1::integer, 1::integer) $$,
  'A clean result is preserved in both event and audit ledgers'
);

select throws_ok(
  $$ update public.document_versions
     set malware_status = 'infected'
     where id = '30000000-0000-0000-0000-00000000e005' $$,
  '23514',
  null,
  'A direct database path cannot rewrite the controlled verdict'
);

insert into public.document_versions (
  id,
  firm_id,
  document_id,
  matter_id,
  version_number,
  storage_path,
  file_name,
  mime_type,
  size_bytes,
  sha256,
  uploaded_by,
  malware_status,
  checksum_verification
) values (
  '30000000-0000-0000-0000-00000000e006',
  '30000000-0000-0000-0000-00000000e001',
  '30000000-0000-0000-0000-00000000e004',
  '30000000-0000-0000-0000-00000000e003',
  2,
  'scan-test/version-two/evidence.pdf',
  'evidence-v2.pdf',
  'application/pdf',
  13,
  'bbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbb',
  '30000000-0000-0000-0000-00000000e002',
  'pending',
  'verified'
);

select results_eq(
  $$ select status
     from public.document_scan_jobs
     where version_id = '30000000-0000-0000-0000-00000000e006' $$,
  $$ values ('queued'::text) $$,
  'A second finalized version receives its own scan job'
);

select set_config('role', 'service_role', true);
select set_config('request.jwt.claims', '{"role":"service_role"}', true);

select results_eq(
  $$ select version_id
     from public.claim_document_scan_job('worker-02', 'private-scanner') $$,
  $$ values ('30000000-0000-0000-0000-00000000e006'::uuid) $$,
  'The second queued version can be claimed independently'
);

select lives_ok(
  $$ select public.record_document_scan_result(
       (select id from public.document_scan_jobs
        where version_id = '30000000-0000-0000-0000-00000000e006'),
       (select claim_token from public.document_scan_jobs
        where version_id = '30000000-0000-0000-0000-00000000e006'),
       'worker-02',
       'error',
       false,
       null,
       'Scanner temporarily unavailable',
       '{"retryable":true}'::jsonb
     ) $$,
  'A scanner failure is recorded without manufacturing a verdict'
);

select set_config('role', 'postgres', true);
select results_eq(
  $$ select job.status, version_record.malware_status, job.last_error
     from public.document_scan_jobs job
     join public.document_versions version_record on version_record.id = job.version_id
     where job.version_id = '30000000-0000-0000-0000-00000000e006' $$,
  $$ values ('error'::text, 'error'::text, 'Scanner temporarily unavailable'::text) $$,
  'An errored job remains unavailable and preserves its diagnostic'
);

select set_config('role', 'service_role', true);
select set_config('request.jwt.claims', '{"role":"service_role"}', true);

select lives_ok(
  $$ select public.retry_document_scan_job(
       (select id from public.document_scan_jobs
        where version_id = '30000000-0000-0000-0000-00000000e006')
     ) $$,
  'An errored scan may be requeued through the controlled retry RPC'
);

select set_config('role', 'postgres', true);
select results_eq(
  $$ select job.status, version_record.malware_status,
            (select count(*)::integer from public.document_scan_events event_record
             where event_record.job_id = job.id and event_record.event_type = 'requeued')
     from public.document_scan_jobs job
     join public.document_versions version_record on version_record.id = job.version_id
     where job.version_id = '30000000-0000-0000-0000-00000000e006' $$,
  $$ values ('queued'::text, 'pending'::text, 1::integer) $$,
  'Retry returns the document to quarantine and records a requeue event'
);

select * from finish();
rollback;
