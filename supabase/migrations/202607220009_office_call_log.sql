-- Guided office call log and callback queue.
--
-- The call register is firm-scoped and readable only by permanent office users.
-- Direct table writes are blocked: controlled RPCs derive the actor from Auth,
-- enforce an approved office role, update current state, append an immutable event,
-- and emit a metadata-minimized audit event in one transaction.

create type public.office_call_status as enum (
  'new',
  'callback_needed',
  'completed',
  'no_action'
);

create type public.office_call_priority as enum (
  'normal',
  'urgent'
);

create type public.office_call_event_type as enum (
  'received',
  'callback_needed',
  'completed',
  'no_action'
);

create table public.office_calls (
  id uuid primary key default gen_random_uuid(),
  firm_id uuid not null references public.firms(id) on delete cascade,
  caller_name text not null
    check (char_length(trim(caller_name)) between 2 and 150),
  phone text not null
    check (char_length(trim(phone)) between 3 and 40),
  email text
    check (email is null or char_length(trim(email)) between 3 and 254),
  subject text not null
    check (char_length(trim(subject)) between 2 and 200),
  message text not null
    check (char_length(trim(message)) between 1 and 3000),
  priority public.office_call_priority not null default 'normal',
  status public.office_call_status not null default 'new',
  callback_for text
    check (callback_for is null or char_length(trim(callback_for)) between 2 and 150),
  callback_due_at timestamptz,
  received_at timestamptz not null default now(),
  closed_at timestamptz,
  closed_by uuid references auth.users(id) on delete set null,
  created_by uuid not null references auth.users(id) on delete restrict,
  updated_by uuid not null references auth.users(id) on delete restrict,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  row_version bigint not null default 1 check (row_version > 0),
  unique (id, firm_id),
  check (
    status <> 'callback_needed'
    or (callback_for is not null and callback_due_at is not null)
  ),
  check (
    status not in ('completed', 'no_action')
    or (closed_at is not null and closed_by is not null)
  )
);

create index office_calls_queue_idx
  on public.office_calls (firm_id, status, callback_due_at, received_at desc);
create index office_calls_received_idx
  on public.office_calls (firm_id, received_at desc, id desc);
create index office_calls_created_by_idx on public.office_calls (created_by);
create index office_calls_updated_by_idx on public.office_calls (updated_by);
create index office_calls_closed_by_idx on public.office_calls (closed_by);

create table public.office_call_events (
  id uuid primary key default gen_random_uuid(),
  firm_id uuid not null references public.firms(id) on delete cascade,
  call_id uuid not null,
  actor_user_id uuid not null references auth.users(id) on delete restrict,
  event_type public.office_call_event_type not null,
  from_status public.office_call_status,
  to_status public.office_call_status not null,
  callback_for text,
  callback_due_at timestamptz,
  note text check (note is null or char_length(note) <= 2000),
  created_at timestamptz not null default now(),
  foreign key (call_id, firm_id)
    references public.office_calls(id, firm_id) on delete cascade
);

create index office_call_events_call_idx
  on public.office_call_events (call_id, firm_id, created_at desc, id desc);
create index office_call_events_firm_idx
  on public.office_call_events (firm_id, created_at desc);
create index office_call_events_actor_idx on public.office_call_events (actor_user_id);

create trigger office_calls_set_updated_at_and_version
  before update on public.office_calls
  for each row execute function public.set_updated_at_and_version();

alter table public.office_calls enable row level security;
alter table public.office_call_events enable row level security;

revoke all on public.office_calls from public, anon, authenticated;
revoke all on public.office_call_events from public, anon, authenticated;
grant select on public.office_calls to authenticated;
grant select on public.office_call_events to authenticated;

create policy office_calls_select_member
  on public.office_calls
  for select
  to authenticated
  using (public.is_firm_member(firm_id));

create policy office_call_events_select_member
  on public.office_call_events
  for select
  to authenticated
  using (public.is_firm_member(firm_id));

create policy require_permanent_user
  on public.office_calls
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
  on public.office_call_events
  as restrictive
  for all
  to authenticated
  using (
    coalesce((((select auth.jwt()) ->> 'is_anonymous')::boolean), false) = false
  )
  with check (
    coalesce((((select auth.jwt()) ->> 'is_anonymous')::boolean), false) = false
  );

create or replace function public.guard_office_call_write()
returns trigger
language plpgsql
set search_path = pg_catalog
as $$
begin
  if tg_op = 'DELETE' then
    raise exception 'Office call records cannot be deleted'
      using errcode = 'check_violation';
  end if;

  if coalesce(current_setting('app.office_call_write', true), '') <> 'allowed' then
    raise exception 'Office calls may only change through the controlled call service'
      using errcode = 'check_violation';
  end if;

  return new;
end;
$$;

revoke all on function public.guard_office_call_write() from public;

create trigger office_calls_guard_insert
  before insert on public.office_calls
  for each row execute function public.guard_office_call_write();
create trigger office_calls_guard_update
  before update on public.office_calls
  for each row execute function public.guard_office_call_write();
create trigger office_calls_guard_delete
  before delete on public.office_calls
  for each row execute function public.guard_office_call_write();

create or replace function public.guard_office_call_event_write()
returns trigger
language plpgsql
set search_path = pg_catalog
as $$
begin
  if tg_op <> 'INSERT' then
    raise exception 'Office call events are append-only and cannot be %', lower(tg_op)
      using errcode = 'check_violation';
  end if;

  if coalesce(current_setting('app.office_call_event_write', true), '') <> 'allowed' then
    raise exception 'Office call events may only be created through the controlled call service'
      using errcode = 'check_violation';
  end if;

  return new;
end;
$$;

revoke all on function public.guard_office_call_event_write() from public;

create trigger office_call_events_guard_insert
  before insert on public.office_call_events
  for each row execute function public.guard_office_call_event_write();
create trigger office_call_events_no_update
  before update on public.office_call_events
  for each row execute function public.guard_office_call_event_write();
create trigger office_call_events_no_delete
  before delete on public.office_call_events
  for each row execute function public.guard_office_call_event_write();

create or replace function public.can_operate_office_calls(p_firm_id uuid)
returns boolean
language sql
stable
security definer
set search_path = pg_catalog, public
as $$
  select public.has_firm_role(
    p_firm_id,
    array[
      'firm_admin',
      'managing_partner',
      'partner',
      'associate',
      'paralegal',
      'legal_secretary'
    ]::public.membership_role[]
  );
$$;

revoke all on function public.can_operate_office_calls(uuid) from public, anon, authenticated, service_role;

create or replace function public.record_office_call(
  p_firm_id uuid,
  p_caller_name text,
  p_phone text,
  p_email text,
  p_subject text,
  p_message text,
  p_priority public.office_call_priority default 'normal',
  p_callback_needed boolean default false,
  p_callback_for text default null,
  p_callback_due_at timestamptz default null,
  p_received_at timestamptz default now()
)
returns uuid
language plpgsql
security definer
set search_path = pg_catalog, public
as $$
declare
  v_actor_id uuid := auth.uid();
  v_call_id uuid;
  v_status public.office_call_status := case
    when p_callback_needed then 'callback_needed'::public.office_call_status
    else 'new'::public.office_call_status
  end;
  v_caller_name text := trim(p_caller_name);
  v_phone text := trim(p_phone);
  v_email text := nullif(trim(coalesce(p_email, '')), '');
  v_subject text := trim(p_subject);
  v_message text := trim(p_message);
  v_callback_for text := nullif(trim(coalesce(p_callback_for, '')), '');
begin
  if v_actor_id is null
     or coalesce(((auth.jwt() ->> 'is_anonymous')::boolean), false) then
    raise exception 'Permanent office authentication is required'
      using errcode = 'insufficient_privilege';
  end if;

  if not public.can_operate_office_calls(p_firm_id) then
    raise exception 'Authorized office access is required to record calls'
      using errcode = 'insufficient_privilege';
  end if;

  if char_length(v_caller_name) not between 2 and 150
     or char_length(v_phone) not between 3 and 40
     or (v_email is not null and char_length(v_email) not between 3 and 254)
     or char_length(v_subject) not between 2 and 200
     or char_length(v_message) not between 1 and 3000
     or p_received_at > now() + interval '5 minutes'
     or (
       p_callback_needed
       and (
         v_callback_for is null
         or char_length(v_callback_for) not between 2 and 150
         or p_callback_due_at is null
       )
     ) then
    raise exception 'Office call details are invalid'
      using errcode = 'check_violation';
  end if;

  perform set_config('app.office_call_write', 'allowed', true);

  insert into public.office_calls (
    firm_id,
    caller_name,
    phone,
    email,
    subject,
    message,
    priority,
    status,
    callback_for,
    callback_due_at,
    received_at,
    created_by,
    updated_by
  ) values (
    p_firm_id,
    v_caller_name,
    v_phone,
    v_email,
    v_subject,
    v_message,
    p_priority,
    v_status,
    case when p_callback_needed then v_callback_for else null end,
    case when p_callback_needed then p_callback_due_at else null end,
    p_received_at,
    v_actor_id,
    v_actor_id
  )
  returning id into v_call_id;

  perform set_config('app.office_call_event_write', 'allowed', true);

  insert into public.office_call_events (
    firm_id,
    call_id,
    actor_user_id,
    event_type,
    from_status,
    to_status,
    callback_for,
    callback_due_at
  ) values (
    p_firm_id,
    v_call_id,
    v_actor_id,
    case
      when p_callback_needed then 'callback_needed'::public.office_call_event_type
      else 'received'::public.office_call_event_type
    end,
    null,
    v_status,
    case when p_callback_needed then v_callback_for else null end,
    case when p_callback_needed then p_callback_due_at else null end
  );

  insert into public.audit_events (
    firm_id,
    actor_user_id,
    event_type,
    entity_table,
    entity_id,
    metadata
  ) values (
    p_firm_id,
    v_actor_id,
    'office_call.received',
    'office_calls',
    v_call_id,
    jsonb_build_object(
      'status', v_status,
      'priority', p_priority,
      'callback_due_at', case when p_callback_needed then p_callback_due_at else null end
    )
  );

  return v_call_id;
end;
$$;

revoke all on function public.record_office_call(
  uuid, text, text, text, text, text, public.office_call_priority,
  boolean, text, timestamptz, timestamptz
) from public, anon, authenticated, service_role;
grant execute on function public.record_office_call(
  uuid, text, text, text, text, text, public.office_call_priority,
  boolean, text, timestamptz, timestamptz
) to authenticated;

create or replace function public.update_office_call_status(
  p_call_id uuid,
  p_status public.office_call_status,
  p_callback_for text default null,
  p_callback_due_at timestamptz default null,
  p_note text default null
)
returns table (
  status public.office_call_status,
  row_version bigint
)
language plpgsql
security definer
set search_path = pg_catalog, public
as $$
declare
  v_actor_id uuid := auth.uid();
  v_call public.office_calls%rowtype;
  v_callback_for text := nullif(trim(coalesce(p_callback_for, '')), '');
  v_note text := nullif(trim(coalesce(p_note, '')), '');
begin
  if v_actor_id is null
     or coalesce(((auth.jwt() ->> 'is_anonymous')::boolean), false) then
    raise exception 'Permanent office authentication is required'
      using errcode = 'insufficient_privilege';
  end if;

  select call_record.*
    into v_call
  from public.office_calls call_record
  where call_record.id = p_call_id
  for update;

  if not found
     or not public.can_operate_office_calls(v_call.firm_id) then
    raise exception 'Authorized office access is required to update this call'
      using errcode = 'insufficient_privilege';
  end if;

  if v_call.status in ('completed', 'no_action') then
    raise exception 'Closed office calls cannot be changed; add a new call record if follow-up resumes'
      using errcode = 'check_violation';
  end if;

  if p_status not in ('callback_needed', 'completed', 'no_action') then
    raise exception 'Choose callback needed, completed or no action'
      using errcode = 'check_violation';
  end if;

  if (v_note is not null and char_length(v_note) > 2000)
     or (
       p_status = 'callback_needed'
       and (
         v_callback_for is null
         or char_length(v_callback_for) not between 2 and 150
         or p_callback_due_at is null
       )
     ) then
    raise exception 'Office call follow-up details are invalid'
      using errcode = 'check_violation';
  end if;

  perform set_config('app.office_call_write', 'allowed', true);

  update public.office_calls
  set status = p_status,
      callback_for = case
        when p_status = 'callback_needed' then v_callback_for
        else callback_for
      end,
      callback_due_at = case
        when p_status = 'callback_needed' then p_callback_due_at
        else callback_due_at
      end,
      closed_at = case
        when p_status in ('completed', 'no_action') then now()
        else null
      end,
      closed_by = case
        when p_status in ('completed', 'no_action') then v_actor_id
        else null
      end,
      updated_by = v_actor_id
  where id = p_call_id
  returning office_calls.status, office_calls.row_version
    into status, row_version;

  perform set_config('app.office_call_event_write', 'allowed', true);

  insert into public.office_call_events (
    firm_id,
    call_id,
    actor_user_id,
    event_type,
    from_status,
    to_status,
    callback_for,
    callback_due_at,
    note
  ) values (
    v_call.firm_id,
    p_call_id,
    v_actor_id,
    p_status::text::public.office_call_event_type,
    v_call.status,
    p_status,
    case when p_status = 'callback_needed' then v_callback_for else v_call.callback_for end,
    case when p_status = 'callback_needed' then p_callback_due_at else v_call.callback_due_at end,
    v_note
  );

  insert into public.audit_events (
    firm_id,
    actor_user_id,
    event_type,
    entity_table,
    entity_id,
    metadata
  ) values (
    v_call.firm_id,
    v_actor_id,
    'office_call.' || p_status::text,
    'office_calls',
    p_call_id,
    jsonb_build_object(
      'from_status', v_call.status,
      'to_status', p_status,
      'callback_due_at', case
        when p_status = 'callback_needed' then p_callback_due_at
        else v_call.callback_due_at
      end
    )
  );

  return next;
end;
$$;

revoke all on function public.update_office_call_status(
  uuid, public.office_call_status, text, timestamptz, text
) from public, anon, authenticated, service_role;
grant execute on function public.update_office_call_status(
  uuid, public.office_call_status, text, timestamptz, text
) to authenticated;
