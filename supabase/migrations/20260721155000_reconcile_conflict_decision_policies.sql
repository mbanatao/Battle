-- Reconcile conflict-decision policies after historical production migrations
-- were applied in a different order than clean installs.
--
-- The decision ledger is append-only. The table-level immutability triggers are
-- the final hard stop, and RLS should independently expose only SELECT plus the
-- canonical lawyer-only INSERT policy. Remove generated UPDATE/DELETE policy
-- variants left by the earlier generic FOR ALL policy splitter.

drop policy if exists conflict_decisions_write on public.conflict_decisions;
drop policy if exists conflict_decisions_write_insert on public.conflict_decisions;
drop policy if exists conflict_decisions_write_update on public.conflict_decisions;
drop policy if exists conflict_decisions_write_delete on public.conflict_decisions;
drop policy if exists conflict_decisions_insert on public.conflict_decisions;

create policy conflict_decisions_insert on public.conflict_decisions
  for insert to authenticated
  with check (
    public.has_firm_role(
      firm_id,
      array['firm_admin', 'managing_partner', 'partner']::public.membership_role[]
    )
  );
