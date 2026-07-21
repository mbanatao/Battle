-- Phase 1A: Enforce "consultation scheduling blocked until conflict clearance"
-- at the database.
--
-- Double-booking was already prevented by a trigger, but the clearance gate
-- lived only in the scheduleConsultation server action. Because intake.status
-- is writable by any intake editor (including the legal secretary), keying the
-- gate off intake.status would be bypassable. The authoritative, immutable
-- signal that a conflict is cleared is a recorded `clear` conflict decision
-- (lawyer-only and append-only per migration 202607210018), so the gate keys
-- off that: a consultation cannot exist without a lawyer's clear decision.

create or replace function public.require_conflict_clearance()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
begin
  -- A cancellation never needs clearance.
  if new.status = 'canceled' then
    return new;
  end if;

  if not exists (
    select 1
    from public.conflict_decisions d
    where d.intake_id = new.intake_id
      and d.firm_id = new.firm_id
      and d.disposition = 'clear'
  ) then
    raise exception 'Consultation cannot be scheduled: the conflict check has not been cleared for this intake'
      using errcode = 'check_violation';
  end if;

  return new;
end;
$$;

create trigger consultations_require_clearance
  before insert on public.consultations
  for each row execute function public.require_conflict_clearance();
