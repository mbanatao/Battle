-- Secretary-assisted scan/capture sessions.
--
-- A capture session binds one user-confirmed matter, one exact file identity and
-- one deterministic storage path before bytes are uploaded. Reusing the same
-- session UUID returns the same document/version identifiers; changing any
-- bound metadata fails closed. Finalization is atomic and idempotent, assigns
-- the selected classification, preserves the private malware quarantine, and
-- records named audit events.

create type public.document_capture_status as enum (
  'authorized',
  'finalized',
  'cancelled'
);

create table public.document_capture_sessions (
  id uuid primary key,
  firm_id uuid not null references public.firms(id) on delete cascade,
  actor_user_id uuid not null references auth.users(id) on delete restrict,
  matter_id uuid not null,
  folder_id uuid,
  document_id uuid not null,
  version_id uuid not null,
  title text not null check (char_length(trim(title)) between 1 and 300),
  classification text not null
    check (classification in ('internal', 'confidential', 'privileged')),
  file_name text not null check (char_length(trim(file_name)) between 1 and 255),
  mime_type text not null check (char_length(trim(mime_type)) between 1 and 160),
  size_bytes bigint not null check (size_bytes between 1 and 26214400),
  storage_path text not null,
  status public.document_capture_status not null default 'authorized',
  expires_at timestamptz not null,
  finalized_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (version_id),
  unique (storage_path),
  foreign key (matter_id, firm_id)
    references public.matters(id, firm_id) on delete cascade,
  foreign key (folder_id, firm_id, matter_id)
    references public.document_folders(id, firm_id, matter_id) on delete restrict,
  check (status <> 'finalized' or finalized_at is not null),
  check (expires_at > created_at)
);

create index document_capture_sessions_firm_actor_idx
  on public.document_capture_sessions (firm_id, actor_user_id, created_at desc);
create index document_capture_sessions_matter_firm_idx
  on public.document_capture_sessions (matter_id, firm_id);
create index document_capture_sessions_folder_firm_matter_idx
  on public.document_capture_sessions (folder_id, firm_id, matter_id);
create index document_capture_sessions_actor_idx
  on public.document_capture_sessions (actor_user_id);
create index document_capture_sessions_status_expiry_idx
  on public.document_capture_sessions (status, expires_at);

alter table public.document_capture_sessions enable row level security;

revoke all on public.document_capture_sessions from public, anon, authenticated, service_role;
grant select on public.document_capture_sessions to authenticated;

create policy document_capture_sessions_select_own
  on public.document_capture_sessions
  for select
  to authenticated
  using (
    actor_user_id = (select auth.uid())
    and public.can_access_matter(matter_id)
  );

create policy require_permanent_user
  on public.document_capture_sessions
  as restrictive
  for all
  to authenticated
  using (
    coalesce((((select auth.jwt()) ->> 'is_anonymous')::boolean), false) = false
  )
  with check (
    coalesce((((select auth.jwt()) ->> 'is_anonymous')::boolean), false) = false
  );

create or replace function public.guard_document_capture_session_write()
returns trigger
language plpgsql
set search_path = pg_catalog
as $$
begin
  if tg_op = 'DELETE' then
    raise exception 'Document capture sessions cannot be deleted'
      using errcode = 'check_violation';
  end if;

  if coalesce(current_setting('app.document_capture_write', true), '') <> 'allowed' then
    raise exception 'Document capture sessions may only change through the controlled capture service'
      using errcode = 'check_violation';
  end if;

  return new;
end;
$$;

revoke all on function public.guard_document_capture_session_write()
  from public, anon, authenticated, service_role;

create trigger document_capture_sessions_guard_insert
  before insert on public.document_capture_sessions
  for each row execute function public.guard_document_capture_session_write();
create trigger document_capture_sessions_guard_update
  before update on public.document_capture_sessions
  for each row execute function public.guard_document_capture_session_write();
create trigger document_capture_sessions_guard_delete
  before delete on public.document_capture_sessions
  for each row execute function public.guard_document_capture_session_write();

create or replace function public.start_document_capture_session(
  p_session_id uuid,
  p_matter_id uuid,
  p_folder_id uuid,
  p_title text,
  p_classification text,
  p_file_name text,
  p_mime_type text,
  p_size_bytes bigint,
  p_matter_confirmed boolean
)
returns table (
  session_id uuid,
  document_id uuid,
  version_id uuid,
  storage_path text,
  capture_status public.document_capture_status,
  expires_at timestamptz
)
language plpgsql
security definer
set search_path = pg_catalog, public
as $$
declare
  v_actor_id uuid := auth.uid();
  v_firm_id uuid;
  v_existing public.document_capture_sessions%rowtype;
  v_document_id uuid;
  v_version_id uuid;
  v_storage_path text;
  v_title text := trim(p_title);
  v_file_name text := trim(p_file_name);
  v_mime_type text := trim(p_mime_type);
  v_classification text := trim(p_classification);
  v_expires_at timestamptz := now() + interval '24 hours';
begin
  if v_actor_id is null
     or coalesce(((auth.jwt() ->> 'is_anonymous')::boolean), false) then
    raise exception 'Permanent office authentication is required'
      using errcode = 'insufficient_privilege';
  end if;

  if p_matter_confirmed is not true then
    raise exception 'Confirm the paper folder and matter number before scanning'
      using errcode = 'check_violation';
  end if;

  select matter_record.firm_id
    into v_firm_id
  from public.matters matter_record
  where matter_record.id = p_matter_id;

  if v_firm_id is null or not public.can_contribute_matter(p_matter_id) then
    raise exception 'Matter contribution access is required for document capture'
      using errcode = 'insufficient_privilege';
  end if;

  if char_length(v_title) not between 1 and 300
     or v_classification not in ('internal', 'confidential', 'privileged')
     or char_length(v_file_name) not between 1 and 255
     or v_file_name ~ '[\\/[:cntrl:]]'
     or char_length(v_mime_type) not between 1 and 160
     or p_size_bytes not between 1 and 26214400 then
    raise exception 'Document capture metadata is invalid'
      using errcode = 'check_violation';
  end if;

  if p_folder_id is not null and not exists (
    select 1
    from public.document_folders folder_record
    where folder_record.id = p_folder_id
      and folder_record.firm_id = v_firm_id
      and folder_record.matter_id = p_matter_id
  ) then
    raise exception 'The selected digital folder does not belong to this matter'
      using errcode = 'foreign_key_violation';
  end if;

  select session_record.*
    into v_existing
  from public.document_capture_sessions session_record
  where session_record.id = p_session_id
  for update;

  if found then
    if v_existing.firm_id <> v_firm_id
       or v_existing.actor_user_id <> v_actor_id
       or v_existing.matter_id <> p_matter_id
       or v_existing.folder_id is distinct from p_folder_id
       or v_existing.title <> v_title
       or v_existing.classification <> v_classification
       or v_existing.file_name <> v_file_name
       or v_existing.mime_type <> v_mime_type
       or v_existing.size_bytes <> p_size_bytes then
      raise exception 'This retry key is already bound to different scan details'
        using errcode = 'check_violation';
    end if;

    if v_existing.status = 'authorized' and v_existing.expires_at <= now() then
      raise exception 'This scan session has expired; start a new capture'
        using errcode = 'check_violation';
    end if;

    return query
    select
      v_existing.id,
      v_existing.document_id,
      v_existing.version_id,
      v_existing.storage_path,
      v_existing.status,
      v_existing.expires_at;
    return;
  end if;

  v_document_id := gen_random_uuid();
  v_version_id := gen_random_uuid();
  v_storage_path := concat_ws(
    '/',
    v_firm_id::text,
    p_matter_id::text,
    v_document_id::text,
    v_version_id::text,
    v_file_name
  );

  perform set_config('app.document_capture_write', 'allowed', true);

  insert into public.document_capture_sessions (
    id,
    firm_id,
    actor_user_id,
    matter_id,
    folder_id,
    document_id,
    version_id,
    title,
    classification,
    file_name,
    mime_type,
    size_bytes,
    storage_path,
    status,
    expires_at
  ) values (
    p_session_id,
    v_firm_id,
    v_actor_id,
    p_matter_id,
    p_folder_id,
    v_document_id,
    v_version_id,
    v_title,
    v_classification,
    v_file_name,
    v_mime_type,
    p_size_bytes,
    v_storage_path,
    'authorized',
    v_expires_at
  );

  insert into public.audit_events (
    firm_id,
    actor_user_id,
    event_type,
    entity_table,
    entity_id,
    metadata
  ) values (
    v_firm_id,
    v_actor_id,
    'document_capture.authorized',
    'document_capture_sessions',
    p_session_id,
    jsonb_build_object(
      'matter_id', p_matter_id,
      'folder_id', p_folder_id,
      'document_id', v_document_id,
      'version_id', v_version_id,
      'classification', v_classification,
      'file_name', v_file_name,
      'mime_type', v_mime_type,
      'size_bytes', p_size_bytes,
      'expires_at', v_expires_at
    )
  );

  return query
  select
    p_session_id,
    v_document_id,
    v_version_id,
    v_storage_path,
    'authorized'::public.document_capture_status,
    v_expires_at;
end;
$$;

revoke all on function public.start_document_capture_session(
  uuid, uuid, uuid, text, text, text, text, bigint, boolean
) from public, anon, authenticated, service_role;
grant execute on function public.start_document_capture_session(
  uuid, uuid, uuid, text, text, text, text, bigint, boolean
) to authenticated;

create or replace function public.finalize_document_capture_session(
  p_session_id uuid,
  p_sha256 text
)
returns table (
  document_id uuid,
  version_id uuid,
  version_number integer,
  classification text
)
language plpgsql
security definer
set search_path = pg_catalog, public, storage
as $$
declare
  v_actor_id uuid := auth.uid();
  v_session public.document_capture_sessions%rowtype;
  v_document_id uuid;
  v_version_id uuid;
  v_version_number integer;
begin
  if v_actor_id is null
     or coalesce(((auth.jwt() ->> 'is_anonymous')::boolean), false) then
    raise exception 'Permanent office authentication is required'
      using errcode = 'insufficient_privilege';
  end if;

  if p_sha256 !~ '^[0-9a-f]{64}$' then
    raise exception 'A lowercase SHA-256 digest is required'
      using errcode = 'check_violation';
  end if;

  select session_record.*
    into v_session
  from public.document_capture_sessions session_record
  where session_record.id = p_session_id
  for update;

  if not found
     or v_session.actor_user_id <> v_actor_id
     or not public.can_contribute_matter(v_session.matter_id) then
    raise exception 'This document capture session is not accessible'
      using errcode = 'insufficient_privilege';
  end if;

  if v_session.status = 'finalized' then
    select version_record.version_number
      into v_version_number
    from public.document_versions version_record
    where version_record.id = v_session.version_id
      and version_record.document_id = v_session.document_id;

    if v_version_number is null then
      raise exception 'The finalized capture record is incomplete'
        using errcode = 'data_exception';
    end if;

    return query
    select
      v_session.document_id,
      v_session.version_id,
      v_version_number,
      v_session.classification;
    return;
  end if;

  if v_session.status <> 'authorized' or v_session.expires_at <= now() then
    raise exception 'This document capture session cannot be finalized'
      using errcode = 'check_violation';
  end if;

  select
    upload_result.document_id,
    upload_result.version_id,
    upload_result.version_number
  into
    v_document_id,
    v_version_id,
    v_version_number
  from public.finalize_document_upload(
    v_session.matter_id,
    v_session.document_id,
    v_session.version_id,
    v_session.title,
    v_session.file_name,
    v_session.mime_type,
    v_session.size_bytes,
    v_session.storage_path,
    p_sha256,
    v_session.folder_id
  ) upload_result;

  update public.documents document_record
  set classification = v_session.classification
  where document_record.id = v_session.document_id
    and document_record.firm_id = v_session.firm_id
    and document_record.matter_id = v_session.matter_id;

  update public.document_versions version_record
  set metadata = version_record.metadata || jsonb_build_object(
    'capture_session_id', v_session.id,
    'capture_source', 'secretary_scan_station',
    'selected_classification', v_session.classification
  )
  where version_record.id = v_session.version_id
    and version_record.firm_id = v_session.firm_id;

  perform set_config('app.document_capture_write', 'allowed', true);

  update public.document_capture_sessions session_record
  set
    status = 'finalized',
    finalized_at = now(),
    updated_at = now()
  where session_record.id = v_session.id;

  insert into public.audit_events (
    firm_id,
    actor_user_id,
    event_type,
    entity_table,
    entity_id,
    metadata
  ) values (
    v_session.firm_id,
    v_actor_id,
    'document_capture.finalized',
    'document_capture_sessions',
    v_session.id,
    jsonb_build_object(
      'matter_id', v_session.matter_id,
      'document_id', v_document_id,
      'version_id', v_version_id,
      'version_number', v_version_number,
      'classification', v_session.classification,
      'sha256', p_sha256,
      'malware_status', 'pending'
    )
  );

  return query
  select
    v_document_id,
    v_version_id,
    v_version_number,
    v_session.classification;
end;
$$;

revoke all on function public.finalize_document_capture_session(uuid, text)
  from public, anon, authenticated, service_role;
grant execute on function public.finalize_document_capture_session(uuid, text)
  to authenticated;
