-- EPIC-020: Events, Deadlines, and Reminders

-- Events
create table public.events (
  id uuid primary key default gen_random_uuid(),
  firm_id uuid not null references public.firms(id) on delete cascade,
  matter_id uuid references public.matters(id) on delete cascade,
  event_type text not null default 'meeting',
  start_at timestamptz not null,
  end_at timestamptz not null,
  timezone text not null default 'UTC',
  location text,
  remote_link text,
  source text,
  organizer_id uuid references auth.users(id) on delete set null,
  title text not null,
  description text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  row_version bigint not null default 1,
  check (end_at >= start_at)
);

create type public.attendee_response as enum ('pending', 'accepted', 'declined', 'tentative');

create table public.event_attendees (
  id uuid primary key default gen_random_uuid(),
  firm_id uuid not null references public.firms(id) on delete cascade,
  event_id uuid not null references public.events(id) on delete cascade,
  user_id uuid references auth.users(id) on delete cascade,
  contact_id uuid references public.contacts(id) on delete cascade,
  role text not null default 'required',
  response public.attendee_response not null default 'pending',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (user_id is not null or contact_id is not null)
);

-- Deadlines
create type public.deadline_severity as enum ('low', 'medium', 'high', 'critical');
create type public.deadline_confirmation as enum ('unconfirmed', 'confirmed', 'waived');

create table public.deadlines (
  id uuid primary key default gen_random_uuid(),
  firm_id uuid not null references public.firms(id) on delete cascade,
  matter_id uuid not null references public.matters(id) on delete cascade,
  title text not null,
  source text,
  source_date timestamptz,
  due_date timestamptz not null,
  calculation_note text,
  confirmation_state public.deadline_confirmation not null default 'unconfirmed',
  confirmer_id uuid references auth.users(id) on delete restrict,
  severity public.deadline_severity not null default 'high',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  row_version bigint not null default 1
);

create table public.deadline_revisions (
  id uuid primary key default gen_random_uuid(),
  firm_id uuid not null references public.firms(id) on delete cascade,
  deadline_id uuid not null references public.deadlines(id) on delete cascade,
  old_due_date timestamptz,
  new_due_date timestamptz not null,
  reason text not null,
  actor_id uuid not null references auth.users(id) on delete restrict,
  created_at timestamptz not null default now()
);

-- Reminders
create type public.reminder_channel as enum ('in_app', 'email', 'sms');
create type public.reminder_state as enum ('pending', 'sent', 'acknowledged', 'escalated', 'cancelled');

create table public.reminder_rules (
  id uuid primary key default gen_random_uuid(),
  firm_id uuid not null references public.firms(id) on delete cascade,
  target_type text not null check(target_type in ('deadline', 'event', 'task')),
  target_id uuid not null,
  offset_minutes integer not null, -- negative for before, positive for after
  channel public.reminder_channel not null default 'in_app',
  recipient_user_id uuid references auth.users(id) on delete cascade,
  recipient_contact_id uuid references public.contacts(id) on delete cascade,
  created_at timestamptz not null default now(),
  check (recipient_user_id is not null or recipient_contact_id is not null)
);

create table public.reminder_instances (
  id uuid primary key default gen_random_uuid(),
  firm_id uuid not null references public.firms(id) on delete cascade,
  rule_id uuid not null references public.reminder_rules(id) on delete cascade,
  scheduled_for timestamptz not null,
  state public.reminder_state not null default 'pending',
  sent_at timestamptz,
  acknowledged_at timestamptz,
  acknowledged_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Triggers
create trigger events_set_updated_at before update on public.events for each row execute function public.set_updated_at_and_version();
create trigger event_attendees_set_updated_at before update on public.event_attendees for each row execute function public.set_updated_at_and_version();
create trigger deadlines_set_updated_at before update on public.deadlines for each row execute function public.set_updated_at_and_version();
create trigger reminder_instances_set_updated_at before update on public.reminder_instances for each row execute function public.set_updated_at_and_version();

-- Audit triggers
create trigger audit_events after insert or update or delete on public.events for each row execute function public.log_row_change();
create trigger audit_deadlines after insert or update or delete on public.deadlines for each row execute function public.log_row_change();
create trigger audit_deadline_revisions after insert or update or delete on public.deadline_revisions for each row execute function public.log_row_change();

-- RLS
alter table public.events enable row level security;
alter table public.event_attendees enable row level security;
alter table public.deadlines enable row level security;
alter table public.deadline_revisions enable row level security;
alter table public.reminder_rules enable row level security;
alter table public.reminder_instances enable row level security;

-- Policies
create policy events_select on public.events for select to authenticated
using (public.has_firm_role(firm_id, array['firm_admin', 'managing_partner', 'partner', 'associate', 'paralegal', 'legal_secretary', 'billing']::public.membership_role[]));

create policy events_write on public.events for all to authenticated
using (public.has_firm_role(firm_id, array['firm_admin', 'managing_partner', 'partner', 'associate', 'paralegal', 'legal_secretary']::public.membership_role[]))
with check (public.has_firm_role(firm_id, array['firm_admin', 'managing_partner', 'partner', 'associate', 'paralegal', 'legal_secretary']::public.membership_role[]));

create policy deadlines_select on public.deadlines for select to authenticated
using (public.has_firm_role(firm_id, array['firm_admin', 'managing_partner', 'partner', 'associate', 'paralegal', 'legal_secretary']::public.membership_role[]));

create policy deadlines_write on public.deadlines for all to authenticated
using (public.has_firm_role(firm_id, array['firm_admin', 'managing_partner', 'partner', 'associate', 'paralegal', 'legal_secretary']::public.membership_role[]))
with check (public.has_firm_role(firm_id, array['firm_admin', 'managing_partner', 'partner', 'associate', 'paralegal', 'legal_secretary']::public.membership_role[]));

create policy deadline_revisions_select on public.deadline_revisions for select to authenticated
using (public.has_firm_role(firm_id, array['firm_admin', 'managing_partner', 'partner', 'associate', 'paralegal', 'legal_secretary']::public.membership_role[]));

create policy deadline_revisions_write on public.deadline_revisions for all to authenticated
using (public.has_firm_role(firm_id, array['firm_admin', 'managing_partner', 'partner', 'associate']::public.membership_role[]))
with check (public.has_firm_role(firm_id, array['firm_admin', 'managing_partner', 'partner', 'associate']::public.membership_role[]));

-- Optimistic lock function for deadlines (ensures revisions are logged)
create or replace function public.update_deadline_concurrently(
  p_firm_id uuid,
  p_deadline_id uuid,
  p_expected_version bigint,
  p_title text,
  p_due_date timestamptz,
  p_reason text,
  p_actor_user_id uuid
)
returns boolean
language plpgsql
security definer
set search_path = public
as $$
declare
  v_current_version bigint;
  v_old_due_date timestamptz;
begin
  select row_version, due_date into v_current_version, v_old_due_date
  from public.deadlines
  where id = p_deadline_id and firm_id = p_firm_id
  for update;

  if not found then
    raise exception 'Deadline not found';
  end if;

  if v_current_version != p_expected_version then
    raise exception 'Concurrent modification detected.';
  end if;

  update public.deadlines
  set
    title = p_title,
    due_date = p_due_date
  where id = p_deadline_id and firm_id = p_firm_id;

  if v_old_due_date is distinct from p_due_date then
    insert into public.deadline_revisions (firm_id, deadline_id, old_due_date, new_due_date, reason, actor_id)
    values (p_firm_id, p_deadline_id, v_old_due_date, p_due_date, p_reason, p_actor_user_id);
  end if;

  return true;
end;
$$;
