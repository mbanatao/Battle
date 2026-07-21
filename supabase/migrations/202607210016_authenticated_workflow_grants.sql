-- Restore the narrow table privileges required for authenticated BatallaOS workflows.
-- Row-level security remains the authorization boundary for every granted table.
-- Anonymous privileges are unchanged here; internal consultation records remain
-- explicitly denied by the preceding migration.

-- Staff read intake records and move an intake into conflict review. Intake
-- creation remains restricted to the hardened convert_inquiry_to_intake RPC.
grant select, update on table public.intakes to authenticated;

-- Intake parties are created by the authenticated guided-intake workflow and
-- remain restricted by same-firm RLS policies.
grant select, insert on table public.intake_parties to authenticated;

-- Conflict checks and candidates are created by the hardened search RPC, then
-- read by the conflict-review screen. Recommendations and final decisions are
-- written directly by role-restricted, same-firm RLS policies.
grant select on table public.conflict_checks to authenticated;
grant select on table public.conflict_candidates to authenticated;
grant select, insert, update on table public.recommendations to authenticated;
grant select, insert on table public.conflict_decisions to authenticated;

-- Deadline revisions are written only by the hardened concurrent-update RPC,
-- but authorized matter users need to read the resulting audit history.
grant select on table public.deadline_revisions to authenticated;

-- Calendar connections are user-owned integration settings. Their RLS policies
-- restrict each authenticated user to the permitted firm/account records.
grant select, insert, update, delete on table public.calendar_connections to authenticated;
