-- Phase 1A: Consultation Scheduling
-- Introduces consultations table and double-booking prevention.
-- This uses a dedicated status type because consultation_status already belongs
-- to the public consultation_requests workflow.

alter type public.intake_status add value if not exists 'consultation_scheduled';
alter type public.intake_status add value if not exists 'converted';

create type public.scheduled_consultation_status as enum (
  'scheduled',
  'completed',
  'no_show',
  'canceled'
);

create table public.consultations (
  id uuid primary key default gen_random_uuid(),
  firm_id uuid not null references public.firms(id) on delete cascade,
  intake_id uuid not null references public.intakes(id) on delete cascade,
  scheduled_start timestamptz not null,
  duration_minutes integer not null default 60 check (duration_minutes between 15 and 480),
  assigned_lawyer_id uuid not null references auth.users(id) on delete restrict,
  status public.scheduled_consultation_status not null default 'scheduled',
  location text not null check (char_length(location) between 2 and 500),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  row_version bigint not null default 1
);

create unique index consultations_one_active_per_intake_idx
  on public.consultations (firm_id, intake_id)
  where status <> 'canceled';

create index consultations_lawyer_schedule_idx
  on public.consultations (firm_id, assigned_lawyer_id, scheduled_start)
  where status <> 'canceled';

create trigger consultations_set_updated_at
before update on public.consultations
for each row execute function public.set_updated_at_and_version();

create trigger audit_consultations
after insert or update or delete on public.consultations
for each row execute function public.log_row_change();

alter table public.consultations enable row level security;

create policy consultations_select on public.consultations
for select to authenticated
using (
  public.has_firm_role(
    firm_id,
    array[
      'firm_admin',
      'managing_partner',
      'partner',
      'associate',
      'paralegal',
      'legal_secretary',
      'billing'
    ]::public.membership_role[]
  )
);

create policy consultations_write on public.consultations
for all to authenticated
using (
  public.has_firm_role(
    firm_id,
    array[
      'firm_admin',
      'managing_partner',
      'partner',
      'associate',
      'paralegal',
      'legal_secretary'
    ]::public.membership_role[]
  )
)
with check (
  public.has_firm_role(
    firm_id,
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

revoke all on public.consultations from anon;
grant select, insert, update, delete on public.consultations to authenticated;

create or replace function public.prevent_double_booking()
returns trigger
language plpgsql
set search_path = public, pg_temp
as $$
declare
  overlapping_id uuid;
begin
  if new.status = 'canceled' then
    return new;
  end if;

  select id into overlapping_id
  from public.consultations
  where firm_id = new.firm_id
    and assigned_lawyer_id = new.assigned_lawyer_id
    and status <> 'canceled'
    and id <> coalesce(new.id, '00000000-0000-0000-0000-000000000000'::uuid)
    and new.scheduled_start < scheduled_start + make_interval(mins => duration_minutes)
    and new.scheduled_start + make_interval(mins => new.duration_minutes) > scheduled_start
  limit 1;

  if overlapping_id is not null then
    raise exception 'Double booking detected. The assigned lawyer is already booked for this time slot.';
  end if;

  return new;
end;
$$;

create trigger trigger_prevent_double_booking
before insert or update on public.consultations
for each row execute function public.prevent_double_booking();

revoke all on function public.prevent_double_booking() from public;
revoke all on function public.prevent_double_booking() from anon;
revoke all on function public.prevent_double_booking() from authenticated;
