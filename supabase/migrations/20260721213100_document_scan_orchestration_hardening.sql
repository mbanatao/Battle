-- Follow-up hardening for the document scan worker boundary.
-- Service-role workers may read queue/event diagnostics but still cannot mutate
-- either table directly; all state changes remain owned by the controlled RPCs.

grant select on public.document_scan_jobs to service_role;
grant select on public.document_scan_events to service_role;

create or replace function public.claim_document_scan_job(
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
  attempt_count integer
)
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

  if char_length(trim(coalesce(p_worker_id, ''))) not between 1 and 160
     or char_length(trim(coalesce(p_provider, ''))) not between 1 and 160 then
    raise exception 'Worker and provider identity are required'
      using errcode = 'check_violation';
  end if;

  select job.*
    into v_job
  from public.document_scan_jobs job
  where job.status = 'queued'
  order by job.requested_at, job.id
  for update skip locked
  limit 1;

  if not found then
    return;
  end if;

  update public.document_scan_jobs as claimed_job
  set
    status = 'scanning',
    provider = trim(p_provider),
    worker_id = trim(p_worker_id),
    attempt_count = claimed_job.attempt_count + 1,
    started_at = now(),
    completed_at = null,
    last_error = null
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
    'claimed',
    v_job.provider,
    v_job.worker_id,
    jsonb_build_object('attempt_count', v_job.attempt_count)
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
    'document_scan.claimed',
    'document_scan_jobs',
    v_job.id,
    jsonb_build_object(
      'version_id', v_job.version_id,
      'provider', v_job.provider,
      'worker_id', v_job.worker_id,
      'attempt_count', v_job.attempt_count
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
    v_job.attempt_count
  from public.document_versions version_record
  where version_record.id = v_job.version_id
    and version_record.firm_id = v_job.firm_id;
end;
$$;

revoke all on function public.claim_document_scan_job(text, text)
  from public, anon, authenticated;
grant execute on function public.claim_document_scan_job(text, text) to service_role;
