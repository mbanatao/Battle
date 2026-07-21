-- EPIC-015: Tasks and Optimistic Concurrency
-- Extends tasks, introduces dependencies and immutable status history, and
-- secures optimistic updates against cross-firm or forged-actor calls.

alter type public.task_status add value if not exists 'in_review' after 'in_progress';

alter table public.tasks
  add column if not exists row_version bigint not null default 1,
  add column if not exists task_type text,
  add column if not exists dependency_state text not null default 'ready',
  add column if not exists estimated_effort numeric check (estimated_effort is null or estimated_effort >= 0),
  add column if not exists completion_evidence text,
  add column if not exists recurrence_reference text;

alter table public.tasks
  add constraint tasks_id_firm_unique unique (id, firm_id);

create table public.task_dependencies (
  id uuid primary key default gen_random_uuid(),
  firm_id uuid not null references public.firms(id) on delete cascade,
  predecessor_id uuid not null,
  successor_id uuid not null,
  dependency_type text not null default 'finish_to_start'
    check (dependency_type in ('finish_to_start','start_to_start','finish_to_finish','start_to_finish')),
  created_at timestamptz not null default now(),
  unique (firm_id, predecessor_id, successor_id),
  check (predecessor_id <> successor_id),
  foreign key (predecessor_id, firm_id) references public.tasks(id, firm_id) on delete cascade,
  foreign key (successor_id, firm_id) references public.tasks(id, firm_id) on delete cascade
);

create table public.task_status_events (
  id uuid primary key default gen_random_uuid(),
  firm_id uuid not null references public.firms(id) on delete cascade,
  task_id uuid not null,
  old_status public.task_status,
  new_status public.task_status not null,
  actor_id uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  foreign key (task_id, firm_id) references public.tasks(id, firm_id) on delete cascade
);

drop trigger if exists tasks_set_updated_at on public.tasks;
create trigger tasks_set_updated_at
before update on public.tasks
for each row execute function public.set_updated_at_and_version();

create trigger audit_task_dependencies
after insert or update or delete on public.task_dependencies
for each row execute function public.log_row_change();

create trigger audit_task_status_events
after insert or update or delete on public.task_status_events
for each row execute function public.log_row_change();

alter table public.task_dependencies enable row level security;
alter table public.task_status_events enable row level security;

create policy task_dependencies_select on public.task_dependencies
for select to authenticated
using (
  exists (
    select 1
    from public.tasks predecessor
    join public.tasks successor
      on successor.id = task_dependencies.successor_id
     and successor.firm_id = task_dependencies.firm_id
    where predecessor.id = task_dependencies.predecessor_id
      and predecessor.firm_id = task_dependencies.firm_id
      and (
        (predecessor.matter_id is null and public.has_firm_role(
          task_dependencies.firm_id,
          array['firm_admin','managing_partner','partner','associate','paralegal','legal_secretary','billing']::public.membership_role[]
        ))
        or public.can_access_matter(predecessor.matter_id)
      )
      and (
        (successor.matter_id is null and public.has_firm_role(
          task_dependencies.firm_id,
          array['firm_admin','managing_partner','partner','associate','paralegal','legal_secretary','billing']::public.membership_role[]
        ))
        or public.can_access_matter(successor.matter_id)
      )
  )
);

create policy task_dependencies_write on public.task_dependencies
for all to authenticated
using (
  exists (
    select 1
    from public.tasks successor
    where successor.id = task_dependencies.successor_id
      and successor.firm_id = task_dependencies.firm_id
      and (
        (successor.matter_id is null and public.has_firm_role(
          task_dependencies.firm_id,
          array['firm_admin','managing_partner','partner','associate','paralegal','legal_secretary']::public.membership_role[]
        ))
        or public.can_contribute_matter(successor.matter_id)
      )
  )
)
with check (
  exists (
    select 1
    from public.tasks predecessor
    join public.tasks successor
      on successor.id = task_dependencies.successor_id
     and successor.firm_id = task_dependencies.firm_id
    where predecessor.id = task_dependencies.predecessor_id
      and predecessor.firm_id = task_dependencies.firm_id
      and (
        (predecessor.matter_id is null and public.has_firm_role(
          task_dependencies.firm_id,
          array['firm_admin','managing_partner','partner','associate','paralegal','legal_secretary']::public.membership_role[]
        ))
        or public.can_contribute_matter(predecessor.matter_id)
      )
      and (
        (successor.matter_id is null and public.has_firm_role(
          task_dependencies.firm_id,
          array['firm_admin','managing_partner','partner','associate','paralegal','legal_secretary']::public.membership_role[]
        ))
        or public.can_contribute_matter(successor.matter_id)
      )
  )
);

create policy task_status_events_select on public.task_status_events
for select to authenticated
using (
  exists (
    select 1
    from public.tasks task_row
    where task_row.id = task_status_events.task_id
      and task_row.firm_id = task_status_events.firm_id
      and (
        (task_row.matter_id is null and public.has_firm_role(
          task_status_events.firm_id,
          array['firm_admin','managing_partner','partner','associate','paralegal','legal_secretary','billing']::public.membership_role[]
        ))
        or public.can_access_matter(task_row.matter_id)
      )
  )
);

grant select, insert, update, delete on public.task_dependencies to authenticated;
grant select on public.task_status_events to authenticated;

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
set search_path = public, pg_temp
as $$
declare
  v_current_version bigint;
  v_old_status public.task_status;
  v_matter_id uuid;
begin
  if auth.uid() is null or auth.uid() <> p_actor_user_id then
    raise exception 'Actor identity mismatch';
  end if;

  select row_version, status, matter_id
  into v_current_version, v_old_status, v_matter_id
  from public.tasks
  where id = p_task_id and firm_id = p_firm_id
  for update;

  if not found then
    raise exception 'Task not found';
  end if;

  if (
    v_matter_id is null
    and not public.has_firm_role(
      p_firm_id,
      array['firm_admin','managing_partner','partner','associate','paralegal','legal_secretary']::public.membership_role[]
    )
  ) or (
    v_matter_id is not null
    and not public.can_contribute_matter(v_matter_id)
  ) then
    raise exception 'Not authorized to update this task';
  end if;

  if p_assigned_to is not null and not exists (
    select 1
    from public.firm_memberships
    where firm_id = p_firm_id
      and user_id = p_assigned_to
      and status = 'active'
  ) then
    raise exception 'Assignee is not an active member of this firm';
  end if;

  if v_current_version <> p_expected_version then
    raise exception 'Concurrent modification detected. Refresh and try again.';
  end if;

  update public.tasks
  set title = p_title,
      description = p_description,
      status = p_status,
      priority = p_priority,
      assigned_to = p_assigned_to,
      due_at = p_due_at
  where id = p_task_id and firm_id = p_firm_id;

  if v_old_status is distinct from p_status then
    insert into public.task_status_events (
      firm_id,
      task_id,
      old_status,
      new_status,
      actor_id
    ) values (
      p_firm_id,
      p_task_id,
      v_old_status,
      p_status,
      p_actor_user_id
    );
  end if;

  return true;
end;
$$;

revoke all on function public.update_task_concurrently(uuid, uuid, bigint, text, text, public.task_status, public.task_priority, uuid, timestamptz, uuid) from public;
revoke all on function public.update_task_concurrently(uuid, uuid, bigint, text, text, public.task_status, public.task_priority, uuid, timestamptz, uuid) from anon;
grant execute on function public.update_task_concurrently(uuid, uuid, bigint, text, text, public.task_status, public.task_priority, uuid, timestamptz, uuid) to authenticated;
