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

-- Deadline revisions are written only by the hardened concurrent-update RPC,
-- but authorized matter users need to read the resulting audit history.
grant select on table public.deadline_revisions to authenticated;

-- Calendar connections are user-owned integration settings. Their RLS policies
-- restrict each authenticated user to the permitted firm/account records.
grant select, insert, update, delete on table public.calendar_connections to authenticated;
