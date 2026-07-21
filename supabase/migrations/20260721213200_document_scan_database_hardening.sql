-- Keep the scan orchestration tables inside the repository-wide database
-- hardening contract: every foreign key has an ordered covering index and every
-- internal RLS table rejects anonymous authenticated sessions.

create index document_scan_jobs_matter_fk_idx
  on public.document_scan_jobs (matter_id, firm_id);

create index document_scan_jobs_document_fk_idx
  on public.document_scan_jobs (document_id, firm_id);

create index document_scan_jobs_version_fk_idx
  on public.document_scan_jobs (version_id, firm_id);

create index document_scan_events_firm_fk_idx
  on public.document_scan_events (firm_id);

create index document_scan_events_job_fk_idx
  on public.document_scan_events (job_id, firm_id);

create index document_scan_events_version_fk_idx
  on public.document_scan_events (version_id, firm_id);

create policy require_permanent_user
  on public.document_scan_jobs
  as restrictive
  for all
  to authenticated
  using (
    coalesce((((select auth.jwt()) ->> 'is_anonymous')::boolean), false) = false
  )
  with check (
    coalesce((((select auth.jwt()) ->> 'is_anonymous')::boolean), false) = false
  );

create policy require_permanent_user
  on public.document_scan_events
  as restrictive
  for all
  to authenticated
  using (
    coalesce((((select auth.jwt()) ->> 'is_anonymous')::boolean), false) = false
  )
  with check (
    coalesce((((select auth.jwt()) ->> 'is_anonymous')::boolean), false) = false
  );
