-- Provider-neutral malware scan orchestration for private legal documents.
--
-- This migration does not pretend that a scanner is connected. It creates the
-- controlled queue/result boundary a private scanner worker must use:
--
--   finalized version -> queued -> scanning -> clean | infected | error
--
-- Files stay unavailable while queued/scanning/error. A clean or infected
-- verdict may only be recorded through the service-role RPC with an explicit
-- verified-result attestation. Every transition is written to an append-only
-- event ledger and to the named audit stream.

create table public.document_scan_jobs (
  id uuid primary key default gen_random_uuid(),
  firm_id uuid not null references public.firms(id) on delete cascade,
  matter_id uuid not null,
  document_id uuid not null,
  version_id uuid not null,
  status text not null default 'queued'
    check (status in ('queued', 'scanning', 'clean', 'infected', 'error')),
  provider text,
  provider_job_id text,
  worker_id text,
  attempt_count integer not null default 0 check (attempt_count between 0 and 100),
  requested_at timestamptz not null default now(),
  started_at timestamptz,
  completed_at timestamptz,
  last_error text,
  result_metadata jsonb not null default '{}'::jsonb,
  unique (id, firm_id),
  unique (version_id),
  foreign key (matter_id, firm_id)
    references public.matters(id, firm_id) on delete cascade,
  foreign key (document_id, firm_id)
    references public.documents(id, firm_id) on delete cascade,
  foreign key (version_id, firm_id)
    references public.document_versions(id, firm_id) on delete cascade
);

create index document_scan_jobs_queue_idx
  on public.document_scan_jobs (status, requested_at, id)
  where status = 'queued';

create index document_scan_jobs_matter_idx
  on public.document_scan_jobs (firm_id, matter_id, requested_at desc);

create table public.document_scan_events (
  id uuid primary key default gen_random_uuid(),
  firm_id uuid not null references public.firms(id) on delete cascade,
  job_id uuid not null,
  version_id uuid not null,
  event_type text not null
    check (event_type in ('queued', 'claimed', 'clean', 'infected', 'error', 'requeued')),
  provider text,
  provider_job_id text,
  worker_id text,
  result_verified boolean,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  foreign key (job_id, firm_id)
    references public.document_scan_jobs(id, firm_id) on delete cascade,
  foreign key (version_id, firm_id)
    references public.document_versions(id, firm_id) on delete cascade
);

create index document_scan_events_job_idx
  on public.document_scan_events (job_id, created_at, id);

alter table public.document_scan_jobs enable row level security;
alter table public.document_scan_events enable row level security;

-- No office or portal role receives direct queue-table access. Workers use the
-- service-role RPCs below; office UI continues to read only the safe verdict on
-- document_versions.
revoke all on public.document_scan_jobs from public, anon, authenticated;
revoke all on public.document_scan_events from public, anon, authenticated;

create or replace function public.document_scan_transition_allowed(
  p_from text,
  p_to text
)
returns boolean
language sql
immutable
set search_path = pg_catalog
as $$
  select case p_from
    when 'queued' then p_to = 'scanning'
    when 'scanning' then p_to in ('clean', 'infected', 'error')
    when 'error' then p_to = 'queued'
    when 'clean' then false
    when 'infected' then false
    else false
  end;
$$;

create or replace function public.enforce_document_scan_job_transition()
returns trigger
language plpgsql
set search_path = pg_catalog, public
as $$
begin
  if new.status is distinct from old.status
     and not public.document_scan_transition_allowed(old.status, new.status) then
    raise exception 'Invalid document scan transition from % to %', old.status, new.status
      using errcode = 'check_violation';
  end if;
  return new;
end;
$$;

create trigger document_scan_jobs_enforce_transition
  before update on public.document_scan_jobs
  for each row execute function public.enforce_document_scan_job_transition();

create or replace function public.forbid_document_scan_event_mutation()
returns trigger
language plpgsql
set search_path = pg_catalog
as $$
begin
  raise exception 'document_scan_events are append-only and cannot be %', lower(tg_op)
    using errcode = 'check_violation';
end;
$$;

create trigger document_scan_events_no_update
  before update on public.document_scan_events
  for each row execute function public.forbid_document_scan_event_mutation();

create trigger document_scan_events_no_delete
  before delete on public.document_scan_events
  for each row execute function public.forbid_document_scan_event_mutation();

-- Even a future broad UPDATE grant must not let an office path manufacture a
-- scan verdict. Controlled RPCs temporarily set this transaction-local guard
-- only around the exact document_versions update they own.
create or replace function public.protect_document_malware_status()
returns trigger
language plpgsql
set search_path = pg_catalog
as $$
begin
  if new.malware_status is distinct from old.malware_status
     and coalesce(current_setting('app.document_scan_transition', true), '') <> 'allowed' then
    raise exception 'Document malware status may only change through the scan-result service'
      using errcode = 'check_violation';
  end if;
  return new;
end;
$$;

create trigger document_versions_protect_malware_status
  before update of malware_status on public.document_versions
  for each row execute function public.protect_document_malware_status();

create or replace function public.enqueue_document_scan_job()
returns trigger
language plpgsql
security definer
set search_path = pg_catalog, public
as $$
declare
  v_job_id uuid;
begin
  if new.malware_status <> 'pending' or new.checksum_verification <> 'verified' then
    return new;
  end if;

  insert into public.document_scan_jobs (
    firm_id,
    matter_id,
    document_id,
    version_id,
    status
  ) values (
    new.firm_id,
    new.matter_id,
    new.document_id,
    new.id,
    'queued'
  )
  on conflict (version_id) do nothing
  returning id into v_job_id;

  if v_job_id is null then
    return new;
  end if;

  insert into public.document_scan_events (
    firm_id,
    job_id,
    version_id,
    event_type,
    metadata
  ) values (
    new.firm_id,
    v_job_id,
    new.id,
    'queued',
    jsonb_build_object(
      'sha256', new.sha256,
      'mime_type', new.mime_type,
      'size_bytes', new.size_bytes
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
    new.firm_id,
    new.uploaded_by,
    'document_scan.queued',
    'document_scan_jobs',
    v_job_id,
    jsonb_build_object(
      'document_id', new.document_id,
      'version_id', new.id,
      'matter_id', new.matter_id
    )
  );

  return new;
end;
$$;

create trigger document_versions_enqueue_scan
  after insert on public.document_versions
  for each row execute function public.enqueue_document_scan_job();

-- Queue any integrity-verified versions that predate this migration. They remain
-- unavailable until a real worker records a verified result.
insert into public.document_scan_jobs (
  firm_id,
  matter_id,
  document_id,
  version_id,
  status,
  requested_at
)
select
  version_record.firm_id,
  version_record.matter_id,
  version_record.document_id,
  version_record.id,
  'queued',
  version_record.created_at
from public.document_versions version_record
where version_record.malware_status = 'pending'
  and version_record.checksum_verification = 'verified'
on conflict (version_id) do nothing;

insert into public.document_scan_events (
  firm_id,
  job_id,
  version_id,
  event_type,
  metadata,
  created_at
)
select
  job.firm_id,
  job.id,
  job.version_id,
  'queued',
  jsonb_build_object('source', 'migration_backfill'),
  job.requested_at
from public.document_scan_jobs job
where not exists (
  select 1
  from public.document_scan_events event_record
  where event_record.job_id = job.id
);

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

  if char_length(trim(p_worker_id)) not between 1 and 160
     or char_length(trim(p_provider)) not between 1 and 160 then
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

  update public.document_scan_jobs
  set
    status = 'scanning',
    provider = trim(p_provider),
    worker_id = trim(p_worker_id),
    attempt_count = attempt_count + 1,
    started_at = now(),
    completed_at = null,
    last_error = null
  where id = v_job.id
  returning * into v_job;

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

create or replace function public.record_document_scan_result(
  p_job_id uuid,
  p_result text,
  p_result_verified boolean,
  p_provider_job_id text default null,
  p_error text default null,
  p_metadata jsonb default '{}'::jsonb
)
returns void
language plpgsql
security definer
set search_path = pg_catalog, public
as $$
declare
  v_job public.document_scan_jobs%rowtype;
  v_event_type text;
begin
  if coalesce(auth.jwt() ->> 'role', '') <> 'service_role' then
    raise exception 'Document scan worker authorization is required'
      using errcode = 'insufficient_privilege';
  end if;

  if p_result not in ('clean', 'infected', 'error') then
    raise exception 'Unsupported document scan result'
      using errcode = 'check_violation';
  end if;

  if p_result in ('clean', 'infected') and p_result_verified is not true then
    raise exception 'A clean or infected verdict requires verified provider evidence'
      using errcode = 'check_violation';
  end if;

  if p_result = 'error' and nullif(trim(coalesce(p_error, '')), '') is null then
    raise exception 'A scan error requires a diagnostic message'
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

  if v_job.status <> 'scanning' then
    raise exception 'Only a scanning job can receive a result'
      using errcode = 'check_violation';
  end if;

  perform set_config('app.document_scan_transition', 'allowed', true);
  update public.document_versions
  set
    malware_status = p_result,
    metadata = metadata || jsonb_build_object(
      'scan_provider', v_job.provider,
      'scan_provider_job_id', nullif(trim(coalesce(p_provider_job_id, '')), ''),
      'scan_result_verified', p_result_verified,
      'scan_completed_at', now()
    ) || coalesce(p_metadata, '{}'::jsonb)
  where id = v_job.version_id
    and firm_id = v_job.firm_id;
  perform set_config('app.document_scan_transition', '', true);

  update public.document_scan_jobs
  set
    status = p_result,
    provider_job_id = nullif(trim(coalesce(p_provider_job_id, '')), ''),
    completed_at = now(),
    last_error = case when p_result = 'error' then trim(p_error) else null end,
    result_metadata = coalesce(p_metadata, '{}'::jsonb)
  where id = v_job.id
  returning * into v_job;

  v_event_type := p_result;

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
    v_event_type,
    v_job.provider,
    v_job.provider_job_id,
    v_job.worker_id,
    p_result_verified,
    coalesce(p_metadata, '{}'::jsonb) ||
      case when p_result = 'error'
        then jsonb_build_object('error', v_job.last_error)
        else '{}'::jsonb
      end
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
      'result_verified', p_result_verified,
      'attempt_count', v_job.attempt_count
    )
  );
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
    result_metadata = '{}'::jsonb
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
  from public, anon, authenticated;
revoke all on function public.record_document_scan_result(uuid, text, boolean, text, text, jsonb)
  from public, anon, authenticated;
revoke all on function public.retry_document_scan_job(uuid)
  from public, anon, authenticated;

grant execute on function public.claim_document_scan_job(text, text) to service_role;
grant execute on function public.record_document_scan_result(uuid, text, boolean, text, text, jsonb) to service_role;
grant execute on function public.retry_document_scan_job(uuid) to service_role;
