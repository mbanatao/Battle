-- Explicitly deny anonymous Data API access to internal consultation records.
-- RLS remains enabled for authenticated staff, but anonymous clients should
-- receive a hard permission denial rather than an empty result set.

revoke all on public.consultations from anon;
grant select, insert, update, delete on public.consultations to authenticated;
