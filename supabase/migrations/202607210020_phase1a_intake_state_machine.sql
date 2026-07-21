-- Phase 1A: Enforce the intake status state machine at the database.
--
-- Intake status was set directly by server actions with no guard, so any intake
-- editor (including the legal secretary) could jump to an illegal status -- e.g.
-- straight from pending to converted, or reactivate a rejected intake. This
-- adds a transition guard on UPDATE. Initial status is left unguarded on INSERT
-- so fixtures and data migrations can seed rows; real intakes are always created
-- as 'pending' by convert_inquiry_to_intake.
--
-- This encodes the currently implemented subset of the machine documented in
-- docs/23_STATE_MACHINES_AND_NUMBERING.md. Expanding the enum to the richer
-- documented states is a tracked product decision (docs/19_DECISION_REGISTER.md).

create or replace function public.intake_transition_allowed(
  p_from public.intake_status,
  p_to public.intake_status
)
returns boolean
language sql
immutable
set search_path = pg_catalog, public
as $$
  select case
    when p_from = p_to then true
    else case p_from
      -- A recorded lawyer decision concludes review, so cleared/rejected are
      -- reachable from pending or conflict_review.
      when 'pending' then p_to in ('conflict_review', 'cleared', 'rejected')
      when 'conflict_review' then p_to in ('cleared', 'rejected')
      when 'cleared' then p_to = 'consultation_scheduled'
      when 'consultation_scheduled' then p_to = 'converted'
      when 'rejected' then false
      when 'converted' then false
    end
  end;
$$;

create or replace function public.enforce_intake_transition()
returns trigger
language plpgsql
set search_path = pg_catalog, public
as $$
begin
  if new.status is distinct from old.status
     and not public.intake_transition_allowed(old.status, new.status) then
    raise exception 'Invalid intake status transition from % to %', old.status, new.status
      using errcode = 'check_violation';
  end if;
  return new;
end;
$$;

create trigger intakes_enforce_transition
  before update on public.intakes
  for each row execute function public.enforce_intake_transition();
