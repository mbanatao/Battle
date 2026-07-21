-- Phase 1A: Append-only conflict decisions and full recommendation lifecycle.
--
-- 1. The final lawyer conflict decision becomes an append-only ledger: recorded
--    decisions are immutable (no update/delete) and, once a terminal clear/block
--    exists, no further decision may be recorded. A non-terminal request_info may
--    still be followed by a later clear/block, which the previous single-row
--    unique constraint made impossible.
-- 2. The recommendation status lifecycle (draft, ready_for_review, returned,
--    accepted, superseded) is enforced at the database: lawyer-only statuses and
--    the allowed state machine cannot be bypassed by a UI path or a personalized
--    title.
--
-- Additive: no rows are dropped and existing recorded rows keep their meaning.

------------------------------------------------------------------------------
-- 1. Conflict decisions become an append-only ledger
------------------------------------------------------------------------------

alter table public.conflict_decisions
  drop constraint if exists conflict_decisions_intake_id_firm_id_key;

create index if not exists conflict_decisions_intake_latest_idx
  on public.conflict_decisions (firm_id, intake_id, created_at desc);

-- Recorded decisions are immutable. The updated_at trigger is now dead weight.
drop trigger if exists conflict_decisions_set_updated_at on public.conflict_decisions;

create or replace function public.forbid_conflict_decision_mutation()
returns trigger
language plpgsql
as $$
begin
  raise exception 'conflict_decisions are append-only; a recorded decision cannot be %', lower(tg_op)
    using errcode = 'check_violation';
end;
$$;

create trigger conflict_decisions_no_update
  before update on public.conflict_decisions
  for each row execute function public.forbid_conflict_decision_mutation();

create trigger conflict_decisions_no_delete
  before delete on public.conflict_decisions
  for each row execute function public.forbid_conflict_decision_mutation();

-- Once a terminal decision (clear/block) exists, the intake decision is final.
create or replace function public.guard_conflict_decision_insert()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
begin
  if exists (
    select 1 from public.conflict_decisions d
    where d.intake_id = new.intake_id
      and d.firm_id = new.firm_id
      and d.disposition in ('clear', 'block')
  ) then
    raise exception 'A final conflict decision has already been recorded for this intake'
      using errcode = 'check_violation';
  end if;
  return new;
end;
$$;

create trigger conflict_decisions_guard_insert
  before insert on public.conflict_decisions
  for each row execute function public.guard_conflict_decision_insert();

-- Replace the FOR ALL write policy with an insert-only policy so RLS itself
-- forbids updates/deletes, mirroring the immutable document_versions pattern.
drop policy if exists conflict_decisions_write on public.conflict_decisions;

create policy conflict_decisions_insert on public.conflict_decisions
  for insert to authenticated
  with check (
    public.has_firm_role(
      firm_id,
      array['firm_admin', 'managing_partner', 'partner']::public.membership_role[]
    )
  );

------------------------------------------------------------------------------
-- 2. Recommendation lifecycle: authority + valid transitions
------------------------------------------------------------------------------

create or replace function public.recommendation_transition_allowed(
  p_from public.recommendation_status,
  p_to public.recommendation_status
)
returns boolean
language sql
immutable
as $$
  select case p_from
    when 'draft' then p_to in ('draft', 'ready_for_review', 'superseded')
    when 'ready_for_review' then p_to in ('ready_for_review', 'returned', 'accepted', 'superseded', 'draft')
    when 'returned' then p_to in ('returned', 'ready_for_review', 'draft', 'superseded')
    when 'accepted' then p_to = 'superseded'
    when 'superseded' then false
  end;
$$;

-- draft / ready_for_review          -> author (associate and up) via RLS
-- returned / accepted / superseded  -> lawyers only (partner and up)
-- Enforced here so a personalized title or UI path cannot grant the authority.
create or replace function public.enforce_recommendation_rules()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
begin
  if new.status in ('returned', 'accepted', 'superseded') then
    if not public.has_firm_role(
      new.firm_id,
      array['firm_admin', 'managing_partner', 'partner']::public.membership_role[]
    ) then
      raise exception 'Only an authorized lawyer may set a recommendation to %', new.status
        using errcode = 'insufficient_privilege';
    end if;
  end if;

  if tg_op = 'INSERT' then
    if new.status not in ('draft', 'ready_for_review') then
      raise exception 'A recommendation must start as draft or ready_for_review'
        using errcode = 'check_violation';
    end if;
    return new;
  end if;

  -- UPDATE
  if old.status = new.status then
    if old.status in ('accepted', 'superseded') then
      raise exception 'A % recommendation is locked and cannot be edited', old.status
        using errcode = 'check_violation';
    end if;
    return new;
  end if;

  if not public.recommendation_transition_allowed(old.status, new.status) then
    raise exception 'Invalid recommendation transition from % to %', old.status, new.status
      using errcode = 'check_violation';
  end if;

  return new;
end;
$$;

create trigger recommendations_enforce_rules
  before insert or update on public.recommendations
  for each row execute function public.enforce_recommendation_rules();
