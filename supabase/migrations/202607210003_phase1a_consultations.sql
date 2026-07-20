-- Phase 1A: Consultation Scheduling
-- Introduces consultations table and double-booking prevention.

create type public.consultation_status as enum ('scheduled', 'completed', 'no_show', 'canceled');

create table public.consultations (
  id uuid primary key default gen_random_uuid(),
  firm_id uuid not null references public.firms(id) on delete cascade,
  intake_id uuid not null references public.intakes(id) on delete cascade,
  scheduled_start timestamptz not null,
  duration_minutes integer not null default 60,
  assigned_lawyer_id uuid not null references auth.users(id) on delete restrict,
  status public.consultation_status not null default 'scheduled',
  location text not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  row_version bigint not null default 1,
  unique(intake_id, firm_id) -- One active consultation per intake for Phase 1A
);

-- Triggers for updated_at and row_version
create trigger consultations_set_updated_at before update on public.consultations for each row execute function public.set_updated_at_and_version();

-- Audit trigger
create trigger audit_consultations after insert or update or delete on public.consultations for each row execute function public.log_row_change();

-- RLS
alter table public.consultations enable row level security;

-- Consultations RLS: Any authorized staff can view and manage consultations
create policy consultations_select on public.consultations for select to authenticated
using (public.has_firm_role(firm_id, array['firm_admin', 'managing_partner', 'partner', 'associate', 'paralegal', 'legal_secretary', 'billing']::public.membership_role[]));

create policy consultations_write on public.consultations for all to authenticated
using (public.has_firm_role(firm_id, array['firm_admin', 'managing_partner', 'partner', 'associate', 'paralegal', 'legal_secretary']::public.membership_role[]))
with check (public.has_firm_role(firm_id, array['firm_admin', 'managing_partner', 'partner', 'associate', 'paralegal', 'legal_secretary']::public.membership_role[]));


-- Double-booking prevention function
create or replace function public.prevent_double_booking()
returns trigger
language plpgsql
as $$
declare
  overlapping_id uuid;
begin
  if NEW.status = 'canceled' then
    return NEW;
  end if;

  select id into overlapping_id
  from public.consultations
  where firm_id = NEW.firm_id
    and assigned_lawyer_id = NEW.assigned_lawyer_id
    and status != 'canceled'
    and id != coalesce(NEW.id, '00000000-0000-0000-0000-000000000000'::uuid)
    -- Check for overlap: new_start < old_end AND new_end > old_start
    and NEW.scheduled_start < (scheduled_start + (duration_minutes || ' minutes')::interval)
    and (NEW.scheduled_start + (NEW.duration_minutes || ' minutes')::interval) > scheduled_start
  limit 1;

  if overlapping_id is not null then
    raise exception 'Double booking detected. The assigned lawyer is already booked for this time slot.';
  end if;

  return NEW;
end;
$$;

create trigger trigger_prevent_double_booking
before insert or update on public.consultations
for each row
execute function public.prevent_double_booking();
