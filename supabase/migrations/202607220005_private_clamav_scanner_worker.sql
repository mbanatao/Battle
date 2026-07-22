-- Connect the provider-neutral scan queue to a real private worker contract.
--
-- A worker claim is now a short-lived lease with an unguessable token. Only the
-- worker holding the current token may renew the lease or record a verdict.
-- Clean/infected results require complete engine evidence, exact object-hash
-- confirmation, and a server-computed immutable report hash. Expired claims may
-- be reclaimed safely; a stale worker cannot submit after reclamation.

alter table public.document_scan_jobs
  add column claim_token uuid,
  add column lease_expires_at timestamptz,
  add column report_sha256 text;

alter table public.document_scan_jobs
  add constraint document_scan_jobs_report_sha256_check
  check (report_sha256 is null or report_sha256 ~ '^[0-9a-f]{64}$');

create index document_scan_jobs_expired_lease_idx
  on public.document_scan_jobs (lease_expires_at, requested_at, id)
  where status = 'scanning';

alter table public.document_scan_events
  drop constraint if exists document_scan_events_event_type_check;

alter table public.document_scan_events
  add constraint document_scan_events_event_type_check
  check (event_type in (
    'queued',
    'claimed',
    'reclaimed',
    'clean',
    'infected',
    'error',
    'requeued'
  ));

drop function if exists public.claim_document_scan_job(text, text);

create function public.claim_document_scan_job(
  p_worker_id text,
  p_provider text
)
returns table (
  job_id uuid,
  firm_id uuid,
  matter_id uuid,
  document_id uuid,
  version_id uuid,
  storage_path text,
  file_name text,
  mime_type text,
  size_bytes bigint,
  sha256 text,
  attempt_count integer,
  claim_token uuid,
  lease_expires_at timestamptz
)
language plpgsql
security definer
set search_path = pg_catalog, public
as $$
declare
  v_job public.document_scan_jobs%rowtype;
  v_previous_worker text;
  v_previous_lease timestamptz;
  v_reclaimed boolean;
  v_event_type text;
begin
  if coalesce(auth.jwt() ->> 'role', '') <> 'service_role' then
    raise exception 'Document scan worker authorization is required'
      using errcode = 'insufficient_privilege';
  end if;

  if char_length(trim(coalesce(p_worker_id, ''))) not between 1 and 160
     or char_length(trim(coalesce(p_provider, ''))) not between 1 and 160 then
    raise exception 'Worker and provider identity are required'
      using errcode = 'check_violation';
  end if;

  select job.*
    into v_job
  from public.document_scan_jobs job
  where job.status = 'queued'
     or (
       job.status = 'scanning'
       and coalesce(job.lease_expires_at, '-infinity'::timestamptz) <= now()
     )
  order by
    case when job.status = 'scanning' then 0 else 1 end,
    job.requested_at,
    job.id
  for update skip locked
  limit 1;

  if not found then
    return;
  end if;

  v_reclaimed := v_job.status = 'scanning';
  v_previous_worker := v_job.worker_id;
  v_previous_lease := v_job.lease_expires_at;
  v_event_type := case when v_reclaimed then 'reclaimed' else 'claimed' end;

  update public.document_scan_jobs as claimed_job
  set
    status = 'scanning',
    provider = trim(p_provider),
    provider_job_id = null,
    worker_id = trim(p_worker_id),
    attempt_count = claimed_job.attempt_count + 1,
    started_at = now(),
    completed_at = null,
    last_error = null,
    result_metadata = '{}'::jsonb,
    claim_token = gen_random_uuid(),
    lease_expires_at = now() + interval '15 minutes',
    report_sha256 = null
  where claimed_job.id = v_job.id
  returning claimed_job.* into v_job;

  insert into public.document_scan_events (
    firm_id,
    job_id,
    version_id,
    event_type,
    provider,
    worker_id,
    metadata
  ) values (
    v_job.firm_id,
    v_job.id,
    v_job.version_id,
    v_event_type,
    v_job.provider,
    v_job.worker_id,
    jsonb_build_object(
      'attempt_count', v_job.attempt_count,
      'lease_expires_at', v_job.lease_expires_at,
      'previous_worker_id', v_previous_worker,
      'previous_lease_expires_at', v_previous_lease
    )
  );

  insert into public.audit_events (
    firm_id,
    actor_user_id,
    event_type,
    entity_table,
    entity_id,
    metadata
  ) values (
    v_job.firm_id,
    null,
    'document_scan.' || v_event_type,
    'document_scan_jobs',
    v_job.id,
    jsonb_build_object(
      'version_id', v_job.version_id,
      'provider', v_job.provider,
      'worker_id', v_job.worker_id,
      'attempt_count', v_job.attempt_count,
      'lease_expires_at', v_job.lease_expires_at,
      'previous_worker_id', v_previous_worker
    )
  );

  return query
  select
    v_job.id,
    v_job.firm_id,
    v_job.matter_id,
    v_job.document_id,
    v_job.version_id,
    version_record.storage_path,
    version_record.file_name,
    version_record.mime_type,
    version_record.size_bytes,
    version_record.sha256,
    v_job.attempt_count,
    v_job.claim_token,
    v_job.lease_expires_at
  from public.document_versions version_record
  where version_record.id = v_job.version_id
    and version_record.firm_id = v_job.firm_id;
end;
$$;

create or replace function public.renew_document_scan_lease(
  p_job_id uuid,
  p_claim_token uuid,
  p_worker_id text
)
returns timestamptz
language plpgsql
security definer
set search_path = pg_catalog, public
as $$
declare
  v_job public.document_scan_jobs%rowtype;
begin
  if coalesce(auth.jwt() ->> 'role', '') <> 'service_role' then
    raise exception 'Document scan worker authorization is required'
      using errcode = 'insufficient_privilege';
  end if;

  select job.*
    into v_job
  from public.document_scan_jobs job
  where job.id = p_job_id
  for update;

  if not found
     or v_job.status <> 'scanning'
     or v_job.claim_token is distinct from p_claim_token
     or v_job.worker_id is distinct from trim(coalesce(p_worker_id, ''))
     or coalesce(v_job.lease_expires_at, '-infinity'::timestamptz) <= now() then
    raise exception 'The current document scan lease is not valid'
      using errcode = 'insufficient_privilege';
  end if;

  update public.document_scan_jobs
  set lease_expires_at = now() + interval '15 minutes'
  where id = v_job.id
  returning lease_expires_at into v_job.lease_expires_at;

  return v_job.lease_expires_at;
end;
$$;

drop function if exists public.record_document_scan_result(uuid, text, boolean, text, text, jsonb);

create function public.record_document_scan_result(
  p_job_id uuid,
  p_claim_token uuid,
  p_worker_id text,
  p_result text,
  p_result_verified boolean,
  p_provider_job_id text default null,
  p_error text default null,
  p_metadata jsonb default '{}'::jsonb
)
returns text
language plpgsql
security definer
set search_path = pg_catalog, public, extensions
as $$
declare
  v_job public.document_scan_jobs%rowtype;
  v_expected_sha256 text;
  v_provider_job_id text := nullif(trim(coalesce(p_provider_job_id, '')), '');
  v_report jsonb;
  v_report_sha256 text;
begin
  if coalesce(auth.jwt() ->> 'role', '') <> 'service_role' then
    raise exception 'Document scan worker authorization is required'
      using errcode = 'insufficient_privilege';
  end if;

  if p_result not in ('clean', 'infected', 'error') then
    raise exception 'Unsupported document scan result'
      using errcode = 'check_violation';
  end if;

  if char_length(trim(coalesce(p_worker_id, ''))) not between 1 and 160 then
    raise exception 'Worker identity is required'
      using errcode = 'check_violation';
  end if;

  if jsonb_typeof(coalesce(p_metadata, '{}'::jsonb)) <> 'object' then
    raise exception 'Scan result metadata must be a JSON object'
      using errcode = 'check_violation';
  end if;

  select job.*
    into v_job
  from public.document_scan_jobs job
  where job.id = p_job_id
  for update;

  if not found then
    raise exception 'Document scan job was not found'
      using errcode = 'no_data_found';
  end if;

  if v_job.status <> 'scanning'
     or v_job.claim_token is distinct from p_claim_token
     or v_job.worker_id is distinct from trim(p_worker_id)
     or coalesce(v_job.lease_expires_at, '-infinity'::timestamptz) <= now() then
    raise exception 'Only the worker holding the current unexpired lease may record a result'
      using errcode = 'insufficient_privilege';
  end if;

  select version_record.sha256
    into v_expected_sha256
  from public.document_versions version_record
  where version_record.id = v_job.version_id
    and version_record.firm_id = v_job.firm_id;

  if v_expected_sha256 is null then
    raise exception 'The document version for this scan job was not found'
      using errcode = 'no_data_found';
  end if;

  if p_result in ('clean', 'infected') then
    if p_result_verified is not true then
      raise exception 'A clean or infected verdict requires verified provider evidence'
        using errcode = 'check_violation';
    end if;

    if v_provider_job_id is null then
      raise exception 'A verified verdict requires a provider job identifier'
        using errcode = 'check_violation';
    end if;

    if coalesce(jsonb_typeof(p_metadata -> 'engine_name'), '') <> 'string'
       or nullif(trim(coalesce(p_metadata ->> 'engine_name', '')), '') is null
       or coalesce(jsonb_typeof(p_metadata -> 'engine_version'), '') <> 'string'
       or nullif(trim(coalesce(p_metadata ->> 'engine_version', '')), '') is null
       or coalesce(jsonb_typeof(p_metadata -> 'definition_version'), '') <> 'string'
       or nullif(trim(coalesce(p_metadata ->> 'definition_version', '')), '') is null
       or coalesce(jsonb_typeof(p_metadata -> 'scan_started_at'), '') <> 'string'
       or coalesce(jsonb_typeof(p_metadata -> 'scan_completed_at'), '') <> 'string' then
      raise exception 'A verified verdict requires complete scanner engine evidence'
        using errcode = 'check_violation';
    end if;

    if lower(coalesce(p_metadata ->> 'object_sha256', '')) <> v_expected_sha256 then
      raise exception 'The scanner evidence does not match the stored object checksum'
        using errcode = 'check_violation';
    end if;
  elsif nullif(trim(coalesce(p_error, '')), '') is null then
    raise exception 'A scan error requires a diagnostic message'
      using errcode = 'check_violation';
  end if;

  v_report := jsonb_build_object(
    'job_id', v_job.id,
    'version_id', v_job.version_id,
    'provider', v_job.provider,
    'provider_job_id', v_provider_job_id,
    'worker_id', v_job.worker_id,
    'attempt_count', v_job.attempt_count,
    'result', p_result,
    'result_verified', p_result_verified,
    'metadata', coalesce(p_metadata, '{}'::jsonb),
    'error', case when p_result = 'error' then trim(p_error) else null end
  );

  v_report_sha256 := encode(
    extensions.digest(convert_to(v_report::text, 'UTF8'), 'sha256'),
    'hex'
  );

  perform set_config('app.document_scan_transition', 'allowed', true);
  update public.document_versions
  set
    malware_status = p_result,
    metadata = metadata || coalesce(p_metadata, '{}'::jsonb) || jsonb_build_object(
      'scan_provider', v_job.provider,
      'scan_provider_job_id', v_provider_job_id,
      'scan_worker_id', v_job.worker_id,
      'scan_result_verified', p_result_verified,
      'scan_report_sha256', v_report_sha256,
      'scan_completed_at', now()
    )
  where id = v_job.version_id
    and firm_id = v_job.firm_id;
  perform set_config('app.document_scan_transition', '', true);

  update public.document_scan_jobs
  set
    status = p_result,
    provider_job_id = v_provider_job_id,
    completed_at = now(),
    last_error = case when p_result = 'error' then trim(p_error) else null end,
    result_metadata = coalesce(p_metadata, '{}'::jsonb),
    report_sha256 = v_report_sha256,
    claim_token = null,
    lease_expires_at = null
  where id = v_job.id
  returning * into v_job;

  insert into public.document_scan_events (
    firm_id,
    job_id,
    version_id,
    event_type,
    provider,
    provider_job_id,
    worker_id,
    result_verified,
    metadata
  ) values (
    v_job.firm_id,
    v_job.id,
    v_job.version_id,
    p_result,
    v_job.provider,
    v_job.provider_job_id,
    v_job.worker_id,
    p_result_verified,
    coalesce(p_metadata, '{}'::jsonb) || jsonb_build_object(
      'report_sha256', v_report_sha256,
      'error', v_job.last_error
    )
  );

  insert into public.audit_events (
    firm_id,
    actor_user_id,
    event_type,
    entity_table,
    entity_id,
    metadata
  ) values (
    v_job.firm_id,
    null,
    'document_scan.' || p_result,
    'document_scan_jobs',
    v_job.id,
    jsonb_build_object(
      'document_id', v_job.document_id,
      'version_id', v_job.version_id,
      'matter_id', v_job.matter_id,
      'provider', v_job.provider,
      'provider_job_id', v_job.provider_job_id,
      'worker_id', v_job.worker_id,
      'result_verified', p_result_verified,
      'attempt_count', v_job.attempt_count,
      'report_sha256', v_report_sha256
    )
  );

  return v_report_sha256;
end;
$$;

create or replace function public.retry_document_scan_job(
  p_job_id uuid
)
returns void
language plpgsql
security definer
set search_path = pg_catalog, public
as $$
declare
  v_job public.document_scan_jobs%rowtype;
begin
  if coalesce(auth.jwt() ->> 'role', '') <> 'service_role' then
    raise exception 'Document scan worker authorization is required'
      using errcode = 'insufficient_privilege';
  end if;

  select job.*
    into v_job
  from public.document_scan_jobs job
  where job.id = p_job_id
  for update;

  if not found then
    raise exception 'Document scan job was not found'
      using errcode = 'no_data_found';
  end if;

  if v_job.status <> 'error' then
    raise exception 'Only an errored scan job can be requeued'
      using errcode = 'check_violation';
  end if;

  perform set_config('app.document_scan_transition', 'allowed', true);
  update public.document_versions
  set malware_status = 'pending'
  where id = v_job.version_id
    and firm_id = v_job.firm_id;
  perform set_config('app.document_scan_transition', '', true);

  update public.document_scan_jobs
  set
    status = 'queued',
    provider = null,
    provider_job_id = null,
    worker_id = null,
    requested_at = now(),
    started_at = null,
    completed_at = null,
    last_error = null,
    result_metadata = '{}'::jsonb,
    claim_token = null,
    lease_expires_at = null,
    report_sha256 = null
  where id = v_job.id
  returning * into v_job;

  insert into public.document_scan_events (
    firm_id,
    job_id,
    version_id,
    event_type,
    metadata
  ) values (
    v_job.firm_id,
    v_job.id,
    v_job.version_id,
    'requeued',
    jsonb_build_object('previous_attempts', v_job.attempt_count)
  );

  insert into public.audit_events (
    firm_id,
    actor_user_id,
    event_type,
    entity_table,
    entity_id,
    metadata
  ) values (
    v_job.firm_id,
    null,
    'document_scan.requeued',
    'document_scan_jobs',
    v_job.id,
    jsonb_build_object(
      'version_id', v_job.version_id,
      'attempt_count', v_job.attempt_count
    )
  );
end;
$$;

revoke all on function public.claim_document_scan_job(text, text)
  from public, anon, authenticated, service_role;
revoke all on function public.renew_document_scan_lease(uuid, uuid, text)
  from public, anon, authenticated, service_role;
revoke all on function public.record_document_scan_result(uuid, uuid, text, text, boolean, text, text, jsonb)
  from public, anon, authenticated, service_role;
revoke all on function public.retry_document_scan_job(uuid)
  from public, anon, authenticated, service_role;

grant execute on function public.claim_document_scan_job(text, text) to service_role;
grant execute on function public.renew_document_scan_lease(uuid, uuid, text) to service_role;
grant execute on function public.record_document_scan_result(uuid, uuid, text, text, boolean, text, text, jsonb) to service_role;
grant execute on function public.retry_document_scan_job(uuid) to service_role;
