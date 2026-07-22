-- Preserve the repository's immutable document-version contract.
--
-- Capture provenance already lives in the durable capture-session row and named
-- audit events. Finalization must not edit the newly-created version metadata
-- after `finalize_document_upload` has recorded it. Replace the orchestration
-- function so it only assigns mutable document-level classification, completes
-- the capture session, and emits the final capture audit event.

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
      'capture_source', 'secretary_scan_station',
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
