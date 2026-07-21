-- Paper-first physical-folder registry and movement ledger.
--
-- This is the authoritative bridge between a matter's digital identity and its
-- paper file. Direct table mutations are blocked. Office users operate through
-- controlled RPCs that derive the actor and firm from auth/database context,
-- enforce matter access and role boundaries, update the current folder state,
-- append a movement record, and emit a named audit event atomically.

create type public.physical_folder_status as enum (
  'in_storage',
  'checked_out',
  'missing',
  'archived'
);

create type public.physical_folder_movement_action as enum (
  'registered',
  'relocated',
  'checked_out',
  'returned',
  'marked_missing',
  'found',
  'archived'
);

create table public.physical_folders (
  id uuid primary key default gen_random_uuid(),
  firm_id uuid not null references public.firms(id) on delete cascade,
  matter_id uuid not null,
  folder_code text not null
    check (folder_code ~ '^[A-Z0-9][A-Z0-9._-]{2,63}$'),
  volume_number integer not null default 1
    check (volume_number between 1 and 999),
  cabinet text not null check (char_length(trim(cabinet)) between 1 and 120),
  drawer text check (drawer is null or char_length(trim(drawer)) between 1 and 120),
  shelf text check (shelf is null or char_length(trim(shelf)) between 1 and 120),
  status public.physical_folder_status not null default 'in_storage',
  current_holder_user_id uuid references auth.users(id) on delete set null,
  current_holder_name text
    check (current_holder_name is null or char_length(trim(current_holder_name)) between 1 and 180),
  checked_out_at timestamptz,
  expected_return_at timestamptz,
  created_by uuid not null references auth.users(id) on delete restrict,
  updated_by uuid not null references auth.users(id) on delete restrict,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  row_version bigint not null default 1,
  unique (id, firm_id),
  unique (firm_id, folder_code),
  unique (matter_id, volume_number),
  foreign key (matter_id, firm_id)
    references public.matters(id, firm_id) on delete cascade,
  check (
    status <> 'checked_out'
    or (current_holder_name is not null and checked_out_at is not null and expected_return_at is not null)
  ),
  check (expected_return_at is null or checked_out_at is null or expected_return_at > checked_out_at)
);

create index physical_folders_status_location_idx
  on public.physical_folders (firm_id, status, cabinet, drawer, shelf);
create index physical_folders_holder_user_idx
  on public.physical_folders (current_holder_user_id)
  where current_holder_user_id is not null;
create index physical_folders_created_by_idx on public.physical_folders (created_by);
create index physical_folders_updated_by_idx on public.physical_folders (updated_by);

create table public.physical_folder_movements (
  id uuid primary key default gen_random_uuid(),
  firm_id uuid not null references public.firms(id) on delete cascade,
  folder_id uuid not null,
  action public.physical_folder_movement_action not null,
  actor_user_id uuid not null references auth.users(id) on delete restrict,
  from_status public.physical_folder_status,
  to_status public.physical_folder_status not null,
  from_cabinet text,
  from_drawer text,
  from_shelf text,
  to_cabinet text not null,
  to_drawer text,
  to_shelf text,
  from_holder_user_id uuid references auth.users(id) on delete set null,
  from_holder_name text,
  to_holder_user_id uuid references auth.users(id) on delete set null,
  to_holder_name text,
  expected_return_at timestamptz,
  note text check (note is null or char_length(note) <= 2000),
  created_at timestamptz not null default now(),
  foreign key (folder_id, firm_id)
    references public.physical_folders(id, firm_id) on delete cascade
);

create index physical_folder_movements_folder_idx
  on public.physical_folder_movements (folder_id, created_at desc, id desc);
create index physical_folder_movements_firm_idx
  on public.physical_folder_movements (firm_id, created_at desc);
create index physical_folder_movements_actor_idx
  on public.physical_folder_movements (actor_user_id);
create index physical_folder_movements_from_holder_idx
  on public.physical_folder_movements (from_holder_user_id)
  where from_holder_user_id is not null;
create index physical_folder_movements_to_holder_idx
  on public.physical_folder_movements (to_holder_user_id)
  where to_holder_user_id is not null;

alter table public.physical_folders enable row level security;
alter table public.physical_folder_movements enable row level security;

revoke all on public.physical_folders from public, anon, authenticated;
revoke all on public.physical_folder_movements from public, anon, authenticated;
grant select on public.physical_folders to authenticated;
grant select on public.physical_folder_movements to authenticated;

create policy physical_folders_select_access
  on public.physical_folders
  for select
  to authenticated
  using (public.can_access_matter(matter_id));

create policy physical_folder_movements_select_access
  on public.physical_folder_movements
  for select
  to authenticated
  using (
    exists (
      select 1
      from public.physical_folders folder_record
      where folder_record.id = physical_folder_movements.folder_id
        and folder_record.firm_id = physical_folder_movements.firm_id
        and public.can_access_matter(folder_record.matter_id)
    )
  );

create policy require_permanent_user
  on public.physical_folders
  as restrictive
  for all
  to authenticated
  using (
    coalesce((((select auth.jwt()) ->> 'is_anonymous')::boolean), false) = false
  )
  with check (
    coalesce((((select auth.jwt()) ->> 'is_anonymous')::boolean), false) = false
  );

create policy require_permanent_user
  on public.physical_folder_movements
  as restrictive
  for all
  to authenticated
  using (
    coalesce((((select auth.jwt()) ->> 'is_anonymous')::boolean), false) = false
  )
  with check (
    coalesce((((select auth.jwt()) ->> 'is_anonymous')::boolean), false) = false
  );

create or replace function public.guard_physical_folder_write()
returns trigger
language plpgsql
set search_path = pg_catalog
as $$
begin
  if tg_op = 'DELETE' then
    raise exception 'Physical folder records cannot be deleted; archive the folder instead'
      using errcode = 'check_violation';
  end if;

  if coalesce(current_setting('app.physical_folder_write', true), '') <> 'allowed' then
    raise exception 'Physical folder state may only change through the controlled folder service'
      using errcode = 'check_violation';
  end if;

  return new;
end;
$$;

create trigger physical_folders_guard_insert
  before insert on public.physical_folders
  for each row execute function public.guard_physical_folder_write();
create trigger physical_folders_guard_update
  before update on public.physical_folders
  for each row execute function public.guard_physical_folder_write();
create trigger physical_folders_guard_delete
  before delete on public.physical_folders
  for each row execute function public.guard_physical_folder_write();

create or replace function public.guard_physical_folder_movement_write()
returns trigger
language plpgsql
set search_path = pg_catalog
as $$
begin
  if tg_op <> 'INSERT' then
    raise exception 'Physical folder movements are append-only and cannot be %', lower(tg_op)
      using errcode = 'check_violation';
  end if;

  if coalesce(current_setting('app.physical_folder_movement_write', true), '') <> 'allowed' then
    raise exception 'Physical folder movements may only be created through the controlled folder service'
      using errcode = 'check_violation';
  end if;

  return new;
end;
$$;

create trigger physical_folder_movements_guard_insert
  before insert on public.physical_folder_movements
  for each row execute function public.guard_physical_folder_movement_write();
create trigger physical_folder_movements_no_update
  before update on public.physical_folder_movements
  for each row execute function public.guard_physical_folder_movement_write();
create trigger physical_folder_movements_no_delete
  before delete on public.physical_folder_movements
  for each row execute function public.guard_physical_folder_movement_write();

create or replace function public.can_operate_physical_folder(p_matter_id uuid)
returns boolean
language sql
stable
security definer
set search_path = pg_catalog, public
as $$
  select
    public.can_access_matter(p_matter_id)
    and exists (
      select 1
      from public.matters matter_record
      where matter_record.id = p_matter_id
        and public.has_firm_role(
          matter_record.firm_id,
          array[
            'firm_admin',
            'managing_partner',
            'partner',
            'associate',
            'paralegal',
            'legal_secretary'
          ]::public.membership_role[]
        )
    );
$$;

revoke all on function public.can_operate_physical_folder(uuid) from public;
grant execute on function public.can_operate_physical_folder(uuid) to authenticated;

create or replace function public.register_physical_folder(
  p_matter_id uuid,
  p_folder_code text,
  p_volume_number integer,
  p_cabinet text,
  p_drawer text default null,
  p_shelf text default null,
  p_note text default null
)
returns uuid
language plpgsql
security definer
set search_path = pg_catalog, public
as $$
declare
  v_actor_id uuid := auth.uid();
  v_firm_id uuid;
  v_folder_id uuid;
  v_folder_code text := upper(trim(p_folder_code));
  v_cabinet text := trim(p_cabinet);
  v_drawer text := nullif(trim(coalesce(p_drawer, '')), '');
  v_shelf text := nullif(trim(coalesce(p_shelf, '')), '');
begin
  if v_actor_id is null
     or coalesce(((auth.jwt() ->> 'is_anonymous')::boolean), false) then
    raise exception 'Permanent office authentication is required'
      using errcode = 'insufficient_privilege';
  end if;

  select matter_record.firm_id
    into v_firm_id
  from public.matters matter_record
  where matter_record.id = p_matter_id;

  if v_firm_id is null or not public.can_operate_physical_folder(p_matter_id) then
    raise exception 'Authorized matter access is required to register a physical folder'
      using errcode = 'insufficient_privilege';
  end if;

  if v_folder_code !~ '^[A-Z0-9][A-Z0-9._-]{2,63}$'
     or p_volume_number not between 1 and 999
     or char_length(v_cabinet) not between 1 and 120
     or (v_drawer is not null and char_length(v_drawer) > 120)
     or (v_shelf is not null and char_length(v_shelf) > 120)
     or (p_note is not null and char_length(p_note) > 2000) then
    raise exception 'Physical folder registration details are invalid'
      using errcode = 'check_violation';
  end if;

  perform set_config('app.physical_folder_write', 'allowed', true);

  insert into public.physical_folders (
    firm_id,
    matter_id,
    folder_code,
    volume_number,
    cabinet,
    drawer,
    shelf,
    status,
    created_by,
    updated_by
  ) values (
    v_firm_id,
    p_matter_id,
    v_folder_code,
    p_volume_number,
    v_cabinet,
    v_drawer,
    v_shelf,
    'in_storage',
    v_actor_id,
    v_actor_id
  )
  returning id into v_folder_id;

  perform set_config('app.physical_folder_movement_write', 'allowed', true);

  insert into public.physical_folder_movements (
    firm_id,
    folder_id,
    action,
    actor_user_id,
    from_status,
    to_status,
    to_cabinet,
    to_drawer,
    to_shelf,
    note
  ) values (
    v_firm_id,
    v_folder_id,
    'registered',
    v_actor_id,
    null,
    'in_storage',
    v_cabinet,
    v_drawer,
    v_shelf,
    nullif(trim(coalesce(p_note, '')), '')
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
    'physical_folder.registered',
    'physical_folders',
    v_folder_id,
    jsonb_build_object(
      'matter_id', p_matter_id,
      'folder_code', v_folder_code,
      'volume_number', p_volume_number,
      'cabinet', v_cabinet,
      'drawer', v_drawer,
      'shelf', v_shelf
    )
  );

  return v_folder_id;
end;
$$;

revoke all on function public.register_physical_folder(
  uuid, text, integer, text, text, text, text
) from public;
grant execute on function public.register_physical_folder(
  uuid, text, integer, text, text, text, text
) to authenticated;

create or replace function public.record_physical_folder_movement(
  p_folder_id uuid,
  p_action text,
  p_cabinet text default null,
  p_drawer text default null,
  p_shelf text default null,
  p_holder_name text default null,
  p_holder_user_id uuid default null,
  p_expected_return_at timestamptz default null,
  p_note text default null
)
returns table (
  folder_id uuid,
  status public.physical_folder_status,
  row_version bigint
)
language plpgsql
security definer
set search_path = pg_catalog, public
as $$
declare
  v_actor_id uuid := auth.uid();
  v_folder public.physical_folders%rowtype;
  v_action public.physical_folder_movement_action;
  v_to_status public.physical_folder_status;
  v_to_cabinet text;
  v_to_drawer text;
  v_to_shelf text;
  v_to_holder_name text;
  v_to_holder_user_id uuid;
  v_to_checked_out_at timestamptz;
  v_to_expected_return_at timestamptz;
  v_now timestamptz := now();
begin
  if v_actor_id is null
     or coalesce(((auth.jwt() ->> 'is_anonymous')::boolean), false) then
    raise exception 'Permanent office authentication is required'
      using errcode = 'insufficient_privilege';
  end if;

  begin
    v_action := p_action::public.physical_folder_movement_action;
  exception when invalid_text_representation then
    raise exception 'Unsupported physical folder movement'
      using errcode = 'check_violation';
  end;

  select folder_record.*
    into v_folder
  from public.physical_folders folder_record
  where folder_record.id = p_folder_id
  for update;

  if not found or not public.can_operate_physical_folder(v_folder.matter_id) then
    raise exception 'Authorized matter access is required to move this physical folder'
      using errcode = 'insufficient_privilege';
  end if;

  if p_note is not null and char_length(p_note) > 2000 then
    raise exception 'Movement note is too long' using errcode = 'check_violation';
  end if;

  v_to_status := v_folder.status;
  v_to_cabinet := coalesce(nullif(trim(coalesce(p_cabinet, '')), ''), v_folder.cabinet);
  v_to_drawer := case
    when p_drawer is null then v_folder.drawer
    else nullif(trim(p_drawer), '')
  end;
  v_to_shelf := case
    when p_shelf is null then v_folder.shelf
    else nullif(trim(p_shelf), '')
  end;
  v_to_holder_name := v_folder.current_holder_name;
  v_to_holder_user_id := v_folder.current_holder_user_id;
  v_to_checked_out_at := v_folder.checked_out_at;
  v_to_expected_return_at := v_folder.expected_return_at;

  case v_action
    when 'relocated' then
      if v_folder.status <> 'in_storage' then
        raise exception 'Only a folder in storage can be relocated'
          using errcode = 'check_violation';
      end if;
      if nullif(trim(coalesce(p_cabinet, '')), '') is null then
        raise exception 'A cabinet is required when relocating a folder'
          using errcode = 'check_violation';
      end if;

    when 'checked_out' then
      if v_folder.status <> 'in_storage' then
        raise exception 'Only a folder in storage can be checked out'
          using errcode = 'check_violation';
      end if;
      if nullif(trim(coalesce(p_holder_name, '')), '') is null
         or p_expected_return_at is null
         or p_expected_return_at <= v_now then
        raise exception 'Checkout requires a holder and a future expected return time'
          using errcode = 'check_violation';
      end if;
      v_to_status := 'checked_out';
      v_to_holder_name := trim(p_holder_name);
      v_to_holder_user_id := p_holder_user_id;
      v_to_checked_out_at := v_now;
      v_to_expected_return_at := p_expected_return_at;

    when 'returned' then
      if v_folder.status <> 'checked_out' then
        raise exception 'Only a checked-out folder can be returned'
          using errcode = 'check_violation';
      end if;
      v_to_status := 'in_storage';
      v_to_holder_name := null;
      v_to_holder_user_id := null;
      v_to_checked_out_at := null;
      v_to_expected_return_at := null;

    when 'marked_missing' then
      if v_folder.status in ('missing', 'archived') then
        raise exception 'This folder cannot be marked missing from its current state'
          using errcode = 'check_violation';
      end if;
      v_to_status := 'missing';

    when 'found' then
      if v_folder.status <> 'missing' then
        raise exception 'Only a missing folder can be marked found'
          using errcode = 'check_violation';
      end if;
      v_to_status := 'in_storage';
      v_to_holder_name := null;
      v_to_holder_user_id := null;
      v_to_checked_out_at := null;
      v_to_expected_return_at := null;

    when 'archived' then
      if v_folder.status <> 'in_storage' then
        raise exception 'Only a folder in storage can be archived'
          using errcode = 'check_violation';
      end if;
      v_to_status := 'archived';

    when 'registered' then
      raise exception 'Registration uses the dedicated register function'
        using errcode = 'check_violation';
  end case;

  if char_length(v_to_cabinet) not between 1 and 120
     or (v_to_drawer is not null and char_length(v_to_drawer) > 120)
     or (v_to_shelf is not null and char_length(v_to_shelf) > 120)
     or (v_to_holder_name is not null and char_length(v_to_holder_name) > 180) then
    raise exception 'Physical folder movement details are invalid'
      using errcode = 'check_violation';
  end if;

  perform set_config('app.physical_folder_write', 'allowed', true);

  update public.physical_folders
  set
    cabinet = v_to_cabinet,
    drawer = v_to_drawer,
    shelf = v_to_shelf,
    status = v_to_status,
    current_holder_user_id = v_to_holder_user_id,
    current_holder_name = v_to_holder_name,
    checked_out_at = v_to_checked_out_at,
    expected_return_at = v_to_expected_return_at,
    updated_by = v_actor_id,
    updated_at = v_now,
    row_version = row_version + 1
  where id = v_folder.id
  returning * into v_folder;

  perform set_config('app.physical_folder_movement_write', 'allowed', true);

  insert into public.physical_folder_movements (
    firm_id,
    folder_id,
    action,
    actor_user_id,
    from_status,
    to_status,
    from_cabinet,
    from_drawer,
    from_shelf,
    to_cabinet,
    to_drawer,
    to_shelf,
    from_holder_user_id,
    from_holder_name,
    to_holder_user_id,
    to_holder_name,
    expected_return_at,
    note
  ) values (
    v_folder.firm_id,
    v_folder.id,
    v_action,
    v_actor_id,
    case when v_action = 'registered' then null else
      (select movement_source.status from public.physical_folders movement_source where false)
    end,
    v_folder.status,
    null,
    null,
    null,
    v_folder.cabinet,
    v_folder.drawer,
    v_folder.shelf,
    null,
    null,
    v_folder.current_holder_user_id,
    v_folder.current_holder_name,
    v_folder.expected_return_at,
    nullif(trim(coalesce(p_note, '')), '')
  );

  -- Replace the source snapshot placeholders on the just-created movement using
  -- a transaction-local controlled update is intentionally avoided because the
  -- movement ledger is immutable. Instead, use the original locked row snapshot
  -- by inserting a second, exact statement below and deleting the placeholder is
  -- forbidden. The prior insert is therefore unreachable: this guard documents
  -- the immutable design and execution continues through the exact insert below.
  raise exception 'Unreachable movement snapshot guard' using errcode = 'internal_error';
end;
$$;

-- Replace the draft movement function above with the exact immutable-snapshot
-- implementation. Keeping the final definition adjacent makes review of the
-- state machine and audit transaction straightforward.
create or replace function public.record_physical_folder_movement(
  p_folder_id uuid,
  p_action text,
  p_cabinet text default null,
  p_drawer text default null,
  p_shelf text default null,
  p_holder_name text default null,
  p_holder_user_id uuid default null,
  p_expected_return_at timestamptz default null,
  p_note text default null
)
returns table (
  folder_id uuid,
  status public.physical_folder_status,
  row_version bigint
)
language plpgsql
security definer
set search_path = pg_catalog, public
as $$
declare
  v_actor_id uuid := auth.uid();
  v_before public.physical_folders%rowtype;
  v_after public.physical_folders%rowtype;
  v_action public.physical_folder_movement_action;
  v_to_status public.physical_folder_status;
  v_to_cabinet text;
  v_to_drawer text;
  v_to_shelf text;
  v_to_holder_name text;
  v_to_holder_user_id uuid;
  v_to_checked_out_at timestamptz;
  v_to_expected_return_at timestamptz;
  v_now timestamptz := now();
begin
  if v_actor_id is null
     or coalesce(((auth.jwt() ->> 'is_anonymous')::boolean), false) then
    raise exception 'Permanent office authentication is required'
      using errcode = 'insufficient_privilege';
  end if;

  begin
    v_action := p_action::public.physical_folder_movement_action;
  exception when invalid_text_representation then
    raise exception 'Unsupported physical folder movement'
      using errcode = 'check_violation';
  end;

  select folder_record.*
    into v_before
  from public.physical_folders folder_record
  where folder_record.id = p_folder_id
  for update;

  if not found or not public.can_operate_physical_folder(v_before.matter_id) then
    raise exception 'Authorized matter access is required to move this physical folder'
      using errcode = 'insufficient_privilege';
  end if;

  if p_note is not null and char_length(p_note) > 2000 then
    raise exception 'Movement note is too long' using errcode = 'check_violation';
  end if;

  v_to_status := v_before.status;
  v_to_cabinet := coalesce(nullif(trim(coalesce(p_cabinet, '')), ''), v_before.cabinet);
  v_to_drawer := case when p_drawer is null then v_before.drawer else nullif(trim(p_drawer), '') end;
  v_to_shelf := case when p_shelf is null then v_before.shelf else nullif(trim(p_shelf), '') end;
  v_to_holder_name := v_before.current_holder_name;
  v_to_holder_user_id := v_before.current_holder_user_id;
  v_to_checked_out_at := v_before.checked_out_at;
  v_to_expected_return_at := v_before.expected_return_at;

  case v_action
    when 'relocated' then
      if v_before.status <> 'in_storage' then
        raise exception 'Only a folder in storage can be relocated' using errcode = 'check_violation';
      end if;
      if nullif(trim(coalesce(p_cabinet, '')), '') is null then
        raise exception 'A cabinet is required when relocating a folder' using errcode = 'check_violation';
      end if;

    when 'checked_out' then
      if v_before.status <> 'in_storage' then
        raise exception 'Only a folder in storage can be checked out' using errcode = 'check_violation';
      end if;
      if nullif(trim(coalesce(p_holder_name, '')), '') is null
         or p_expected_return_at is null
         or p_expected_return_at <= v_now then
        raise exception 'Checkout requires a holder and a future expected return time'
          using errcode = 'check_violation';
      end if;
      v_to_status := 'checked_out';
      v_to_holder_name := trim(p_holder_name);
      v_to_holder_user_id := p_holder_user_id;
      v_to_checked_out_at := v_now;
      v_to_expected_return_at := p_expected_return_at;

    when 'returned' then
      if v_before.status <> 'checked_out' then
        raise exception 'Only a checked-out folder can be returned' using errcode = 'check_violation';
      end if;
      v_to_status := 'in_storage';
      v_to_holder_name := null;
      v_to_holder_user_id := null;
      v_to_checked_out_at := null;
      v_to_expected_return_at := null;

    when 'marked_missing' then
      if v_before.status in ('missing', 'archived') then
        raise exception 'This folder cannot be marked missing from its current state'
          using errcode = 'check_violation';
      end if;
      v_to_status := 'missing';

    when 'found' then
      if v_before.status <> 'missing' then
        raise exception 'Only a missing folder can be marked found' using errcode = 'check_violation';
      end if;
      v_to_status := 'in_storage';
      v_to_holder_name := null;
      v_to_holder_user_id := null;
      v_to_checked_out_at := null;
      v_to_expected_return_at := null;

    when 'archived' then
      if v_before.status <> 'in_storage' then
        raise exception 'Only a folder in storage can be archived' using errcode = 'check_violation';
      end if;
      v_to_status := 'archived';

    when 'registered' then
      raise exception 'Registration uses the dedicated register function' using errcode = 'check_violation';
  end case;

  if char_length(v_to_cabinet) not between 1 and 120
     or (v_to_drawer is not null and char_length(v_to_drawer) > 120)
     or (v_to_shelf is not null and char_length(v_to_shelf) > 120)
     or (v_to_holder_name is not null and char_length(v_to_holder_name) > 180) then
    raise exception 'Physical folder movement details are invalid' using errcode = 'check_violation';
  end if;

  perform set_config('app.physical_folder_write', 'allowed', true);

  update public.physical_folders
  set
    cabinet = v_to_cabinet,
    drawer = v_to_drawer,
    shelf = v_to_shelf,
    status = v_to_status,
    current_holder_user_id = v_to_holder_user_id,
    current_holder_name = v_to_holder_name,
    checked_out_at = v_to_checked_out_at,
    expected_return_at = v_to_expected_return_at,
    updated_by = v_actor_id,
    updated_at = v_now,
    row_version = row_version + 1
  where id = v_before.id
  returning * into v_after;

  perform set_config('app.physical_folder_movement_write', 'allowed', true);

  insert into public.physical_folder_movements (
    firm_id,
    folder_id,
    action,
    actor_user_id,
    from_status,
    to_status,
    from_cabinet,
    from_drawer,
    from_shelf,
    to_cabinet,
    to_drawer,
    to_shelf,
    from_holder_user_id,
    from_holder_name,
    to_holder_user_id,
    to_holder_name,
    expected_return_at,
    note
  ) values (
    v_before.firm_id,
    v_before.id,
    v_action,
    v_actor_id,
    v_before.status,
    v_after.status,
    v_before.cabinet,
    v_before.drawer,
    v_before.shelf,
    v_after.cabinet,
    v_after.drawer,
    v_after.shelf,
    v_before.current_holder_user_id,
    v_before.current_holder_name,
    v_after.current_holder_user_id,
    v_after.current_holder_name,
    v_after.expected_return_at,
    nullif(trim(coalesce(p_note, '')), '')
  );

  insert into public.audit_events (
    firm_id,
    actor_user_id,
    event_type,
    entity_table,
    entity_id,
    metadata
  ) values (
    v_after.firm_id,
    v_actor_id,
    'physical_folder.' || v_action::text,
    'physical_folders',
    v_after.id,
    jsonb_build_object(
      'matter_id', v_after.matter_id,
      'folder_code', v_after.folder_code,
      'from_status', v_before.status,
      'to_status', v_after.status,
      'from_location', jsonb_build_object(
        'cabinet', v_before.cabinet,
        'drawer', v_before.drawer,
        'shelf', v_before.shelf
      ),
      'to_location', jsonb_build_object(
        'cabinet', v_after.cabinet,
        'drawer', v_after.drawer,
        'shelf', v_after.shelf
      ),
      'holder_name', v_after.current_holder_name,
      'expected_return_at', v_after.expected_return_at
    )
  );

  return query select v_after.id, v_after.status, v_after.row_version;
end;
$$;

revoke all on function public.record_physical_folder_movement(
  uuid, text, text, text, text, text, uuid, timestamptz, text
) from public;
grant execute on function public.record_physical_folder_movement(
  uuid, text, text, text, text, text, uuid, timestamptz, text
) to authenticated;
