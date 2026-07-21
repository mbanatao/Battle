-- Private document upload foundation.
--
-- Upload bytes go directly to the private `matter-documents` bucket through a
-- short-lived signed upload token. This RPC is the only finalization path: it
-- derives the firm and actor from trusted database/auth context, verifies the
-- exact matter-scoped object path, and atomically creates document/version
-- metadata after the application has verified byte size and SHA-256.

alter table public.document_versions
  add constraint document_versions_sha256_format
  check (sha256 is null or sha256 ~ '^[0-9a-f]{64}$')
  not valid;

alter table public.document_versions
  validate constraint document_versions_sha256_format;

create or replace function public.finalize_document_upload(
  p_matter_id uuid,
  p_document_id uuid,
  p_version_id uuid,
  p_title text,
  p_file_name text,
  p_mime_type text,
  p_size_bytes bigint,
  p_storage_path text,
  p_sha256 text,
  p_folder_id uuid default null
)
returns table (
  document_id uuid,
  version_id uuid,
  version_number integer
)
language plpgsql
security definer
set search_path = pg_catalog, public, storage
as $$
declare
  v_actor_id uuid := auth.uid();
  v_firm_id uuid;
  v_version_number integer;
  v_existing_document public.documents%rowtype;
  v_path_parts text[];
begin
  if v_actor_id is null then
    raise exception 'Authentication is required'
      using errcode = 'insufficient_privilege';
  end if;

  if coalesce(((auth.jwt() ->> 'is_anonymous')::boolean), false) then
    raise exception 'Permanent office authentication is required'
      using errcode = 'insufficient_privilege';
  end if;

  select m.firm_id
    into v_firm_id
  from public.matters m
  where m.id = p_matter_id;

  if v_firm_id is null or not public.can_contribute_matter(p_matter_id) then
    raise exception 'Matter contribution access is required'
      using errcode = 'insufficient_privilege';
  end if;

  if char_length(trim(p_title)) not between 1 and 300 then
    raise exception 'Document title is invalid' using errcode = 'check_violation';
  end if;

  if char_length(trim(p_file_name)) not between 1 and 255
     or char_length(trim(p_mime_type)) not between 1 and 160
     or p_size_bytes <= 0
     or p_size_bytes > 26214400
     or p_sha256 !~ '^[0-9a-f]{64}$' then
    raise exception 'Document metadata is invalid' using errcode = 'check_violation';
  end if;

  v_path_parts := string_to_array(p_storage_path, '/');
  if cardinality(v_path_parts) <> 5
     or v_path_parts[1] <> v_firm_id::text
     or v_path_parts[2] <> p_matter_id::text
     or v_path_parts[3] <> p_document_id::text
     or v_path_parts[4] <> p_version_id::text
     or v_path_parts[5] <> p_file_name then
    raise exception 'Storage path does not match the authorized document identity'
      using errcode = 'check_violation';
  end if;

  if not exists (
    select 1
    from storage.objects object_record
    where object_record.bucket_id = 'matter-documents'
      and object_record.name = p_storage_path
  ) then
    raise exception 'Uploaded object was not found in private storage'
      using errcode = 'check_violation';
  end if;

  if p_folder_id is not null and not exists (
    select 1
    from public.document_folders folder_record
    where folder_record.id = p_folder_id
      and folder_record.firm_id = v_firm_id
      and folder_record.matter_id = p_matter_id
  ) then
    raise exception 'Document folder does not belong to this matter'
      using errcode = 'foreign_key_violation';
  end if;

  select document_record.*
    into v_existing_document
  from public.documents document_record
  where document_record.id = p_document_id
  for update;

  if found then
    if v_existing_document.firm_id <> v_firm_id
       or v_existing_document.matter_id <> p_matter_id then
      raise exception 'Document does not belong to this matter'
        using errcode = 'insufficient_privilege';
    end if;

    select coalesce(max(version_record.version_number), 0) + 1
      into v_version_number
    from public.document_versions version_record
    where version_record.document_id = p_document_id;
  else
    v_version_number := 1;

    insert into public.documents (
      id,
      firm_id,
      matter_id,
      folder_id,
      title,
      document_status,
      classification,
      privilege_state,
      owner_id,
      current_version,
      created_by
    ) values (
      p_document_id,
      v_firm_id,
      p_matter_id,
      p_folder_id,
      trim(p_title),
      'draft',
      'confidential',
      'unreviewed',
      v_actor_id,
      v_version_number,
      v_actor_id
    );
  end if;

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
    ocr_status,
    checksum_verification,
    metadata
  ) values (
    p_version_id,
    v_firm_id,
    p_document_id,
    p_matter_id,
    v_version_number,
    p_storage_path,
    p_file_name,
    p_mime_type,
    p_size_bytes,
    p_sha256,
    v_actor_id,
    'pending',
    'pending',
    'verified',
    jsonb_build_object('finalized_at', now(), 'scan_gate', 'required')
  );

  if v_version_number > 1 then
    update public.documents
    set current_version = v_version_number
    where id = p_document_id;
  end if;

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
    'document_version.created',
    'document_versions',
    p_version_id,
    jsonb_build_object(
      'document_id', p_document_id,
      'matter_id', p_matter_id,
      'version_number', v_version_number,
      'sha256', p_sha256,
      'mime_type', p_mime_type,
      'size_bytes', p_size_bytes,
      'malware_status', 'pending'
    )
  );

  return query select p_document_id, p_version_id, v_version_number;
end;
$$;

revoke all on function public.finalize_document_upload(
  uuid, uuid, uuid, text, text, text, bigint, text, text, uuid
) from public;

grant execute on function public.finalize_document_upload(
  uuid, uuid, uuid, text, text, text, bigint, text, text, uuid
) to authenticated;
