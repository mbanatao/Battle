-- EPIC-015: Tasks and Optimistic Concurrency
-- Extends tasks, introduces task_dependencies and task_status_events

alter table public.tasks
  add column row_version bigint not null default 1,
  add column task_type text,
  add column dependency_state text not null default 'ready',
  add column estimated_effort numeric,
  add column completion_evidence text,
  add column recurrence_reference text;

create table public.task_dependencies (
  id uuid primary key default gen_random_uuid(),
  firm_id uuid not null references public.firms(id) on delete cascade,
  predecessor_id uuid not null references public.tasks(id) on delete cascade,
  successor_id uuid not null references public.tasks(id) on delete cascade,
  dependency_type text not null default 'finish_to_start',
  created_at timestamptz not null default now(),
  unique(predecessor_id, successor_id)
);

create table public.task_status_events (
  id uuid primary key default gen_random_uuid(),
  firm_id uuid not null references public.firms(id) on delete cascade,
  task_id uuid not null references public.tasks(id) on delete cascade,
  old_status public.task_status,
  new_status public.task_status not null,
  actor_id uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now()
);

-- Triggers
create trigger tasks_set_updated_at before update on public.tasks for each row execute function public.set_updated_at_and_version();

-- Audit triggers
create trigger audit_task_dependencies after insert or update or delete on public.task_dependencies for each row execute function public.log_row_change();
create trigger audit_task_status_events after insert or update or delete on public.task_status_events for each row execute function public.log_row_change();

-- RLS
alter table public.task_dependencies enable row level security;
alter table public.task_status_events enable row level security;

-- Task Dependencies
create policy task_dependencies_select on public.task_dependencies for select to authenticated
using (public.has_firm_role(firm_id, array['firm_admin', 'managing_partner', 'partner', 'associate', 'paralegal', 'legal_secretary', 'billing']::public.membership_role[]));

create policy task_dependencies_write on public.task_dependencies for all to authenticated
using (public.has_firm_role(firm_id, array['firm_admin', 'managing_partner', 'partner', 'associate', 'paralegal', 'legal_secretary']::public.membership_role[]))
with check (public.has_firm_role(firm_id, array['firm_admin', 'managing_partner', 'partner', 'associate', 'paralegal', 'legal_secretary']::public.membership_role[]));

-- Task Status Events
create policy task_status_events_select on public.task_status_events for select to authenticated
using (public.has_firm_role(firm_id, array['firm_admin', 'managing_partner', 'partner', 'associate', 'paralegal', 'legal_secretary', 'billing']::public.membership_role[]));

create policy task_status_events_write on public.task_status_events for all to authenticated
using (public.has_firm_role(firm_id, array['firm_admin', 'managing_partner', 'partner', 'associate', 'paralegal', 'legal_secretary']::public.membership_role[]))
with check (public.has_firm_role(firm_id, array['firm_admin', 'managing_partner', 'partner', 'associate', 'paralegal', 'legal_secretary']::public.membership_role[]));

-- Function to update task with optimistic concurrency
create or replace function public.update_task_concurrently(
  p_firm_id uuid,
  p_task_id uuid,
  p_expected_version bigint,
  p_title text,
  p_description text,
  p_status public.task_status,
  p_priority public.task_priority,
  p_assigned_to uuid,
  p_due_at timestamptz,
  p_actor_user_id uuid
)
returns boolean
language plpgsql
security definer
set search_path = public
as $$
declare
  v_current_version bigint;
  v_old_status public.task_status;
begin
  select row_version, status into v_current_version, v_old_status
  from public.tasks
  where id = p_task_id and firm_id = p_firm_id
  for update;

  if not found then
    raise exception 'Task not found';
  end if;

  if v_current_version != p_expected_version then
    raise exception 'Concurrent modification detected. Task has been modified by another user. Please refresh and try again.';
  end if;

  update public.tasks
  set
    title = p_title,
    description = p_description,
    status = p_status,
    priority = p_priority,
    assigned_to = p_assigned_to,
    due_at = p_due_at
  where id = p_task_id and firm_id = p_firm_id;

  if v_old_status is distinct from p_status then
    insert into public.task_status_events (firm_id, task_id, old_status, new_status, actor_id)
    values (p_firm_id, p_task_id, v_old_status, p_status, p_actor_user_id);
  end if;

  return true;
end;
$$;

revoke all on function public.update_task_concurrently(uuid, uuid, bigint, text, text, public.task_status, public.task_priority, uuid, timestamptz, uuid) from public;
grant execute on function public.update_task_concurrently(uuid, uuid, bigint, text, text, public.task_status, public.task_priority, uuid, timestamptz, uuid) to authenticated;
