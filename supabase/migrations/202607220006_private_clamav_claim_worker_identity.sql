-- Return the worker identity bound to a scan lease so worker diagnostics and
-- database tests can verify the exact claimant from the controlled RPC response.
-- The function remains service-role only and the claim token remains required for
-- every renewal or result submission.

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
  worker_id text,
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
    v_job.worker_id,
    v_job.claim_token,
    v_job.lease_expires_at
  from public.document_versions version_record
  where version_record.id = v_job.version_id
    and version_record.firm_id = v_job.firm_id;
end;
$$;

revoke all on function public.claim_document_scan_job(text, text)
  from public, anon, authenticated, service_role;
grant execute on function public.claim_document_scan_job(text, text) to service_role;
