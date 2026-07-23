-- Secretary "I'm not sure — send this for checking" Needs Review lane.
--
-- The secretary (an older, non-technical clerical user) can escalate any
-- uncertain record to a firm-scoped Needs Review queue instead of guessing.
-- Reviewers (non-secretary office staff) triage and resolve; legal-authority
-- questions may only be resolved by a lawyer. Items and their event history are
-- firm-scoped, controlled entirely through SECURITY DEFINER RPCs (direct table
-- writes are blocked), retry-safe (idempotency), and protected against silent
-- concurrent overwrites (optimistic row_version). Every transition appends an
-- immutable event and a metadata-minimized audit event in one transaction.

create type public.needs_review_status as enum (
  'open',
  'assigned',
  'in_review',
  'resolved',
  'cancelled'
);

create type public.needs_review_reason as enum (
  'possible_duplicate',
  'unclear_matter_number',
  'paper_digital_mismatch',
  'legal_question',
  'unknown_callback_owner',
  'uncertain_urgency',
  'uncertain_document_classification',
  'other'
);

create type public.needs_review_source as enum (
  'new_client',
  'call',
  'schedule',
  'scan',
  'folder',
  'matter',
  'other'
);

create type public.needs_review_event_type as enum (
  'created',
  'assigned',
  'review_started',
  'resolved',
  'cancelled'
);

create table public.needs_review_items (
  id uuid primary key default gen_random_uuid(),
  firm_id uuid not null references public.firms(id) on delete cascade,
  source_workflow public.needs_review_source not null,
  source_table text
    check (source_table is null or char_length(trim(source_table)) between 2 and 63),
  source_record_id uuid,
  reason public.needs_review_reason not null,
  explanation text
    check (explanation is null or char_length(trim(explanation)) between 2 and 2000),
  entered_snapshot jsonb not null default '{}'::jsonb
    check (jsonb_typeof(entered_snapshot) = 'object' and pg_column_size(entered_snapshot) <= 8000),
  assigned_reviewer_id uuid references auth.users(id) on delete set null,
  status public.needs_review_status not null default 'open',
  resolution text
    check (resolution is null or char_length(trim(resolution)) between 2 and 2000),
  resolved_by uuid references auth.users(id) on delete set null,
  resolved_at timestamptz,
  request_id uuid not null,
  idempotency_key text not null
    check (char_length(idempotency_key) between 8 and 200),
  created_by uuid not null references auth.users(id) on delete restrict,
  updated_by uuid not null references auth.users(id) on delete restrict,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  row_version bigint not null default 1 check (row_version > 0),
  unique (id, firm_id),
  unique (firm_id, created_by, idempotency_key),
  -- "other" always needs an explanation; the secretary must say what is unclear.
  check (reason <> 'other' or (explanation is not null and char_length(trim(explanation)) >= 2)),
  -- assigned items always name a reviewer.
  check (status <> 'assigned' or assigned_reviewer_id is not null),
  -- resolved items always carry a resolution and resolver.
  check (
    status <> 'resolved'
    or (resolution is not null and resolved_by is not null and resolved_at is not null)
  )
);

create index needs_review_queue_idx
  on public.needs_review_items (firm_id, status, created_at desc, id desc);
create index needs_review_reviewer_idx
  on public.needs_review_items (firm_id, assigned_reviewer_id, status)
  where assigned_reviewer_id is not null;
create index needs_review_reason_idx
  on public.needs_review_items (firm_id, reason, status);
create index needs_review_source_ref_idx
  on public.needs_review_items (firm_id, source_table, source_record_id)
  where source_record_id is not null;
create index needs_review_created_by_idx on public.needs_review_items (created_by);
create index needs_review_updated_by_idx on public.needs_review_items (updated_by);
create index needs_review_reviewer_fk_idx on public.needs_review_items (assigned_reviewer_id);
create index needs_review_resolved_by_idx on public.needs_review_items (resolved_by);

create table public.needs_review_events (
  id uuid primary key default gen_random_uuid(),
  firm_id uuid not null references public.firms(id) on delete cascade,
  item_id uuid not null,
  actor_user_id uuid not null references auth.users(id) on delete restrict,
  event_type public.needs_review_event_type not null,
  from_status public.needs_review_status,
  to_status public.needs_review_status not null,
  assigned_reviewer_id uuid,
  note text check (note is null or char_length(note) <= 2000),
  created_at timestamptz not null default now(),
  foreign key (item_id, firm_id)
    references public.needs_review_items(id, firm_id) on delete cascade
);

create index needs_review_events_item_idx
  on public.needs_review_events (item_id, firm_id, created_at desc, id desc);
create index needs_review_events_firm_idx
  on public.needs_review_events (firm_id, created_at desc);
create index needs_review_events_actor_idx on public.needs_review_events (actor_user_id);

create trigger needs_review_items_set_updated_at_and_version
  before update on public.needs_review_items
  for each row execute function public.set_updated_at_and_version();

alter table public.needs_review_items enable row level security;
alter table public.needs_review_events enable row level security;

revoke all on public.needs_review_items from public, anon, authenticated;
revoke all on public.needs_review_events from public, anon, authenticated;
grant select on public.needs_review_items to authenticated;
grant select on public.needs_review_events to authenticated;

-- Firm members read their own firm's queue only. Clients (portal users) are not
-- firm members and therefore cannot see the office review queue at all.
create policy needs_review_items_select_member
  on public.needs_review_items
  for select
  to authenticated
  using (public.is_firm_member(firm_id));

create policy needs_review_events_select_member
  on public.needs_review_events
  for select
  to authenticated
  using (public.is_firm_member(firm_id));

create policy require_permanent_user
  on public.needs_review_items
  as restrictive
  for all
  to authenticated
  using (coalesce((((select auth.jwt()) ->> 'is_anonymous')::boolean), false) = false)
  with check (coalesce((((select auth.jwt()) ->> 'is_anonymous')::boolean), false) = false);

create policy require_permanent_user
  on public.needs_review_events
  as restrictive
  for all
  to authenticated
  using (coalesce((((select auth.jwt()) ->> 'is_anonymous')::boolean), false) = false)
  with check (coalesce((((select auth.jwt()) ->> 'is_anonymous')::boolean), false) = false);

-- Direct table writes are blocked; only the controlled RPCs (which set the GUC)
-- may write. Items may never be deleted; events are strictly append-only.
create or replace function public.guard_needs_review_item_write()
returns trigger
language plpgsql
set search_path = pg_catalog
as $$
begin
  if tg_op = 'DELETE' then
    raise exception 'Needs Review items cannot be deleted'
      using errcode = 'check_violation';
  end if;

  if coalesce(current_setting('app.needs_review_write', true), '') <> 'allowed' then
    raise exception 'Needs Review items may only change through the controlled review service'
      using errcode = 'check_violation';
  end if;

  return new;
end;
$$;

revoke all on function public.guard_needs_review_item_write() from public;

create trigger needs_review_items_guard_insert
  before insert on public.needs_review_items
  for each row execute function public.guard_needs_review_item_write();
create trigger needs_review_items_guard_update
  before update on public.needs_review_items
  for each row execute function public.guard_needs_review_item_write();
create trigger needs_review_items_guard_delete
  before delete on public.needs_review_items
  for each row execute function public.guard_needs_review_item_write();

create or replace function public.guard_needs_review_event_write()
returns trigger
language plpgsql
set search_path = pg_catalog
as $$
begin
  if tg_op <> 'INSERT' then
    raise exception 'Needs Review events are append-only and cannot be %', lower(tg_op)
      using errcode = 'check_violation';
  end if;

  if coalesce(current_setting('app.needs_review_event_write', true), '') <> 'allowed' then
    raise exception 'Needs Review events may only be created through the controlled review service'
      using errcode = 'check_violation';
  end if;

  return new;
end;
$$;

revoke all on function public.guard_needs_review_event_write() from public;

create trigger needs_review_events_guard_insert
  before insert on public.needs_review_events
  for each row execute function public.guard_needs_review_event_write();
create trigger needs_review_events_no_update
  before update on public.needs_review_events
  for each row execute function public.guard_needs_review_event_write();
create trigger needs_review_events_no_delete
  before delete on public.needs_review_events
  for each row execute function public.guard_needs_review_event_write();

-- Any office staff, including the secretary, may raise a Needs Review item.
create or replace function public.can_create_needs_review(p_firm_id uuid)
returns boolean
language sql
stable
security definer
set search_path = pg_catalog, public
as $$
  select public.has_firm_role(
    p_firm_id,
    array[
      'firm_admin','managing_partner','partner','associate','paralegal','legal_secretary'
    ]::public.membership_role[]
  );
$$;

revoke all on function public.can_create_needs_review(uuid) from public, anon, authenticated, service_role;

-- Reviewers triage and resolve. The secretary escalates but does not self-review
-- the office queue, so legal_secretary is deliberately excluded here.
create or replace function public.can_review_needs_review(p_firm_id uuid)
returns boolean
language sql
stable
security definer
set search_path = pg_catalog, public
as $$
  select public.has_firm_role(
    p_firm_id,
    array['firm_admin','managing_partner','partner','associate','paralegal']::public.membership_role[]
  );
$$;

revoke all on function public.can_review_needs_review(uuid) from public, anon, authenticated, service_role;

-- Legal-authority questions may only be resolved by a lawyer.
create or replace function public.can_resolve_legal_needs_review(p_firm_id uuid)
returns boolean
language sql
stable
security definer
set search_path = pg_catalog, public
as $$
  select public.has_firm_role(
    p_firm_id,
    array['firm_admin','managing_partner','partner']::public.membership_role[]
  );
$$;

revoke all on function public.can_resolve_legal_needs_review(uuid) from public, anon, authenticated, service_role;

-- Create (retry-safe): a repeated call with the same idempotency key returns the
-- original item rather than creating a duplicate.
create or replace function public.create_needs_review(
  p_firm_id uuid,
  p_source_workflow public.needs_review_source,
  p_reason public.needs_review_reason,
  p_explanation text,
  p_entered_snapshot jsonb,
  p_request_id uuid,
  p_idempotency_key text,
  p_source_table text default null,
  p_source_record_id uuid default null,
  p_assigned_reviewer_id uuid default null
)
returns uuid
language plpgsql
security definer
set search_path = pg_catalog, public
as $$
declare
  v_actor_id uuid := auth.uid();
  v_item_id uuid;
  v_existing_id uuid;
  v_explanation text := nullif(trim(coalesce(p_explanation, '')), '');
  v_source_table text := nullif(trim(coalesce(p_source_table, '')), '');
  v_snapshot jsonb := coalesce(p_entered_snapshot, '{}'::jsonb);
  v_status public.needs_review_status;
begin
  if v_actor_id is null
     or coalesce(((auth.jwt() ->> 'is_anonymous')::boolean), false) then
    raise exception 'Permanent office authentication is required'
      using errcode = 'insufficient_privilege';
  end if;

  if not public.can_create_needs_review(p_firm_id) then
    raise exception 'Authorized office access is required to send an item for checking'
      using errcode = 'insufficient_privilege';
  end if;

  -- Idempotent retry: return the item already recorded for this key.
  select id into v_existing_id
  from public.needs_review_items
  where firm_id = p_firm_id
    and created_by = v_actor_id
    and idempotency_key = p_idempotency_key;

  if v_existing_id is not null then
    return v_existing_id;
  end if;

  if char_length(coalesce(p_idempotency_key, '')) not between 8 and 200
     or (p_reason = 'other' and v_explanation is null)
     or (v_explanation is not null and char_length(v_explanation) > 2000)
     or jsonb_typeof(v_snapshot) <> 'object'
     or pg_column_size(v_snapshot) > 8000 then
    raise exception 'The item to check is incomplete or too large'
      using errcode = 'check_violation';
  end if;

  -- An assigned reviewer, if named, must be an authorized reviewer in this firm.
  if p_assigned_reviewer_id is not null then
    if not exists (
      select 1 from public.firm_memberships fm
      where fm.firm_id = p_firm_id
        and fm.user_id = p_assigned_reviewer_id
        and fm.status = 'active'
        and fm.role = any(array['firm_admin','managing_partner','partner','associate','paralegal']::public.membership_role[])
    ) then
      raise exception 'The chosen reviewer is not an authorized office reviewer'
        using errcode = 'check_violation';
    end if;
    v_status := 'assigned';
  else
    v_status := 'open';
  end if;

  perform set_config('app.needs_review_write', 'allowed', true);

  insert into public.needs_review_items (
    firm_id, source_workflow, source_table, source_record_id, reason, explanation,
    entered_snapshot, assigned_reviewer_id, status, request_id, idempotency_key,
    created_by, updated_by
  ) values (
    p_firm_id, p_source_workflow, v_source_table, p_source_record_id, p_reason, v_explanation,
    v_snapshot, p_assigned_reviewer_id, v_status, p_request_id, p_idempotency_key,
    v_actor_id, v_actor_id
  )
  returning id into v_item_id;

  perform set_config('app.needs_review_event_write', 'allowed', true);

  insert into public.needs_review_events (
    firm_id, item_id, actor_user_id, event_type, from_status, to_status, assigned_reviewer_id
  ) values (
    p_firm_id, v_item_id, v_actor_id, 'created', null, v_status, p_assigned_reviewer_id
  );

  insert into public.audit_events (
    firm_id, actor_user_id, event_type, entity_table, entity_id, metadata
  ) values (
    p_firm_id, v_actor_id, 'needs_review.created', 'needs_review_items', v_item_id,
    jsonb_build_object(
      'reason', p_reason,
      'source_workflow', p_source_workflow,
      'status', v_status,
      'assigned', p_assigned_reviewer_id is not null,
      'request_id', p_request_id
    )
  );

  return v_item_id;
exception
  when unique_violation then
    -- Concurrent retry with the same idempotency key: return the winner's item.
    select id into v_existing_id
    from public.needs_review_items
    where firm_id = p_firm_id
      and created_by = v_actor_id
      and idempotency_key = p_idempotency_key;
    return v_existing_id;
end;
$$;

revoke all on function public.create_needs_review(
  uuid, public.needs_review_source, public.needs_review_reason, text, jsonb, uuid, text, text, uuid, uuid
) from public, anon, authenticated, service_role;
grant execute on function public.create_needs_review(
  uuid, public.needs_review_source, public.needs_review_reason, text, jsonb, uuid, text, text, uuid, uuid
) to authenticated;

-- Shared helper: load an item for update with authorization + optimistic-version
-- and terminal-state checks. Returns the locked row.
create or replace function public.lock_needs_review_for_action(
  p_item_id uuid,
  p_expected_row_version bigint
)
returns public.needs_review_items
language plpgsql
security definer
set search_path = pg_catalog, public
as $$
declare
  v_actor_id uuid := auth.uid();
  v_item public.needs_review_items%rowtype;
begin
  if v_actor_id is null
     or coalesce(((auth.jwt() ->> 'is_anonymous')::boolean), false) then
    raise exception 'Permanent office authentication is required'
      using errcode = 'insufficient_privilege';
  end if;

  select item.* into v_item
  from public.needs_review_items item
  where item.id = p_item_id
  for update;

  if not found or not public.is_firm_member(v_item.firm_id) then
    raise exception 'This item could not be found in your office queue'
      using errcode = 'insufficient_privilege';
  end if;

  if v_item.row_version <> p_expected_row_version then
    raise exception 'This item was changed by someone else. Please refresh and try again.'
      using errcode = 'serialization_failure';
  end if;

  return v_item;
end;
$$;

revoke all on function public.lock_needs_review_for_action(uuid, bigint)
  from public, anon, authenticated, service_role;

create or replace function public.assign_needs_review(
  p_item_id uuid,
  p_reviewer_id uuid,
  p_expected_row_version bigint,
  p_note text default null
)
returns table (status public.needs_review_status, row_version bigint)
language plpgsql
security definer
set search_path = pg_catalog, public
as $$
declare
  v_actor_id uuid := auth.uid();
  v_item public.needs_review_items%rowtype;
  v_note text := nullif(trim(coalesce(p_note, '')), '');
begin
  v_item := public.lock_needs_review_for_action(p_item_id, p_expected_row_version);

  if not public.can_review_needs_review(v_item.firm_id) then
    raise exception 'Only an authorized office reviewer can assign items'
      using errcode = 'insufficient_privilege';
  end if;

  if v_item.status in ('resolved', 'cancelled') then
    raise exception 'This item is already closed and cannot be reassigned'
      using errcode = 'check_violation';
  end if;

  if p_reviewer_id is null
     or not exists (
       select 1 from public.firm_memberships fm
       where fm.firm_id = v_item.firm_id
         and fm.user_id = p_reviewer_id
         and fm.status = 'active'
         and fm.role = any(array['firm_admin','managing_partner','partner','associate','paralegal']::public.membership_role[])
     ) then
    raise exception 'Choose an authorized office reviewer'
      using errcode = 'check_violation';
  end if;

  perform set_config('app.needs_review_write', 'allowed', true);

  update public.needs_review_items
  set status = 'assigned',
      assigned_reviewer_id = p_reviewer_id,
      updated_by = v_actor_id
  where id = p_item_id
  returning needs_review_items.status, needs_review_items.row_version
    into status, row_version;

  perform set_config('app.needs_review_event_write', 'allowed', true);

  insert into public.needs_review_events (
    firm_id, item_id, actor_user_id, event_type, from_status, to_status, assigned_reviewer_id, note
  ) values (
    v_item.firm_id, p_item_id, v_actor_id, 'assigned', v_item.status, 'assigned', p_reviewer_id, v_note
  );

  insert into public.audit_events (
    firm_id, actor_user_id, event_type, entity_table, entity_id, metadata
  ) values (
    v_item.firm_id, v_actor_id, 'needs_review.assigned', 'needs_review_items', p_item_id,
    jsonb_build_object('from_status', v_item.status, 'reviewer_assigned', true)
  );

  return next;
end;
$$;

revoke all on function public.assign_needs_review(uuid, uuid, bigint, text)
  from public, anon, authenticated, service_role;
grant execute on function public.assign_needs_review(uuid, uuid, bigint, text) to authenticated;

create or replace function public.start_needs_review(
  p_item_id uuid,
  p_expected_row_version bigint,
  p_note text default null
)
returns table (status public.needs_review_status, row_version bigint)
language plpgsql
security definer
set search_path = pg_catalog, public
as $$
declare
  v_actor_id uuid := auth.uid();
  v_item public.needs_review_items%rowtype;
  v_note text := nullif(trim(coalesce(p_note, '')), '');
begin
  v_item := public.lock_needs_review_for_action(p_item_id, p_expected_row_version);

  if not public.can_review_needs_review(v_item.firm_id) then
    raise exception 'Only an authorized office reviewer can review items'
      using errcode = 'insufficient_privilege';
  end if;

  if v_item.status not in ('open', 'assigned') then
    raise exception 'Only open or assigned items can be moved into review'
      using errcode = 'check_violation';
  end if;

  perform set_config('app.needs_review_write', 'allowed', true);

  update public.needs_review_items
  set status = 'in_review',
      assigned_reviewer_id = coalesce(assigned_reviewer_id, v_actor_id),
      updated_by = v_actor_id
  where id = p_item_id
  returning needs_review_items.status, needs_review_items.row_version
    into status, row_version;

  perform set_config('app.needs_review_event_write', 'allowed', true);

  insert into public.needs_review_events (
    firm_id, item_id, actor_user_id, event_type, from_status, to_status, assigned_reviewer_id, note
  ) values (
    v_item.firm_id, p_item_id, v_actor_id, 'review_started', v_item.status, 'in_review',
    coalesce(v_item.assigned_reviewer_id, v_actor_id), v_note
  );

  insert into public.audit_events (
    firm_id, actor_user_id, event_type, entity_table, entity_id, metadata
  ) values (
    v_item.firm_id, v_actor_id, 'needs_review.review_started', 'needs_review_items', p_item_id,
    jsonb_build_object('from_status', v_item.status)
  );

  return next;
end;
$$;

revoke all on function public.start_needs_review(uuid, bigint, text)
  from public, anon, authenticated, service_role;
grant execute on function public.start_needs_review(uuid, bigint, text) to authenticated;

create or replace function public.resolve_needs_review(
  p_item_id uuid,
  p_resolution text,
  p_expected_row_version bigint
)
returns table (status public.needs_review_status, row_version bigint)
language plpgsql
security definer
set search_path = pg_catalog, public
as $$
declare
  v_actor_id uuid := auth.uid();
  v_item public.needs_review_items%rowtype;
  v_resolution text := nullif(trim(coalesce(p_resolution, '')), '');
begin
  v_item := public.lock_needs_review_for_action(p_item_id, p_expected_row_version);

  if not public.can_review_needs_review(v_item.firm_id) then
    raise exception 'Only an authorized office reviewer can resolve items'
      using errcode = 'insufficient_privilege';
  end if;

  -- Legal-authority questions require a lawyer; the secretary and non-lawyer
  -- staff cannot close them.
  if v_item.reason = 'legal_question'
     and not public.can_resolve_legal_needs_review(v_item.firm_id) then
    raise exception 'A legal question can only be resolved by an authorized lawyer'
      using errcode = 'insufficient_privilege';
  end if;

  if v_item.status in ('resolved', 'cancelled') then
    raise exception 'This item is already closed'
      using errcode = 'check_violation';
  end if;

  if v_resolution is null or char_length(v_resolution) not between 2 and 2000 then
    raise exception 'Write what was decided so the record is clear'
      using errcode = 'check_violation';
  end if;

  perform set_config('app.needs_review_write', 'allowed', true);

  update public.needs_review_items
  set status = 'resolved',
      resolution = v_resolution,
      resolved_by = v_actor_id,
      resolved_at = now(),
      updated_by = v_actor_id
  where id = p_item_id
  returning needs_review_items.status, needs_review_items.row_version
    into status, row_version;

  perform set_config('app.needs_review_event_write', 'allowed', true);

  insert into public.needs_review_events (
    firm_id, item_id, actor_user_id, event_type, from_status, to_status, assigned_reviewer_id, note
  ) values (
    v_item.firm_id, p_item_id, v_actor_id, 'resolved', v_item.status, 'resolved',
    v_item.assigned_reviewer_id, v_resolution
  );

  insert into public.audit_events (
    firm_id, actor_user_id, event_type, entity_table, entity_id, metadata
  ) values (
    v_item.firm_id, v_actor_id, 'needs_review.resolved', 'needs_review_items', p_item_id,
    jsonb_build_object('from_status', v_item.status, 'reason', v_item.reason)
  );

  return next;
end;
$$;

revoke all on function public.resolve_needs_review(uuid, text, bigint)
  from public, anon, authenticated, service_role;
grant execute on function public.resolve_needs_review(uuid, text, bigint) to authenticated;

create or replace function public.cancel_needs_review(
  p_item_id uuid,
  p_note text,
  p_expected_row_version bigint
)
returns table (status public.needs_review_status, row_version bigint)
language plpgsql
security definer
set search_path = pg_catalog, public
as $$
declare
  v_actor_id uuid := auth.uid();
  v_item public.needs_review_items%rowtype;
  v_note text := nullif(trim(coalesce(p_note, '')), '');
begin
  v_item := public.lock_needs_review_for_action(p_item_id, p_expected_row_version);

  -- The original creator may withdraw their own item; reviewers may cancel any.
  if v_item.created_by <> v_actor_id
     and not public.can_review_needs_review(v_item.firm_id) then
    raise exception 'Only the person who raised this item or an office reviewer can cancel it'
      using errcode = 'insufficient_privilege';
  end if;

  if v_item.status in ('resolved', 'cancelled') then
    raise exception 'This item is already closed'
      using errcode = 'check_violation';
  end if;

  if v_note is null or char_length(v_note) not between 2 and 2000 then
    raise exception 'Give a short reason for cancelling this item'
      using errcode = 'check_violation';
  end if;

  perform set_config('app.needs_review_write', 'allowed', true);

  update public.needs_review_items
  set status = 'cancelled',
      updated_by = v_actor_id
  where id = p_item_id
  returning needs_review_items.status, needs_review_items.row_version
    into status, row_version;

  perform set_config('app.needs_review_event_write', 'allowed', true);

  insert into public.needs_review_events (
    firm_id, item_id, actor_user_id, event_type, from_status, to_status, assigned_reviewer_id, note
  ) values (
    v_item.firm_id, p_item_id, v_actor_id, 'cancelled', v_item.status, 'cancelled',
    v_item.assigned_reviewer_id, v_note
  );

  insert into public.audit_events (
    firm_id, actor_user_id, event_type, entity_table, entity_id, metadata
  ) values (
    v_item.firm_id, v_actor_id, 'needs_review.cancelled', 'needs_review_items', p_item_id,
    jsonb_build_object('from_status', v_item.status)
  );

  return next;
end;
$$;

revoke all on function public.cancel_needs_review(uuid, text, bigint)
  from public, anon, authenticated, service_role;
grant execute on function public.cancel_needs_review(uuid, text, bigint) to authenticated;
