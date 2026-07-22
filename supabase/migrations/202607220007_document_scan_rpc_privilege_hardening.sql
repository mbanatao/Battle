-- Reconcile document-upload and scan-function privileges after historical
-- migration ordering left internal trigger helpers and the upload finalizer with
-- broader EXECUTE grants in production than the repository contract intends.
--
-- Trigger functions execute through their table triggers and do not need API
-- roles to call them directly. The upload finalizer is an authenticated-user
-- boundary only. Scanner worker RPCs remain service-role only.

revoke all on function public.finalize_document_upload(
  uuid, uuid, uuid, text, text, text, bigint, text, text, uuid
) from public, anon, authenticated, service_role;
grant execute on function public.finalize_document_upload(
  uuid, uuid, uuid, text, text, text, bigint, text, text, uuid
) to authenticated;

revoke all on function public.enqueue_document_scan_job()
  from public, anon, authenticated, service_role;
revoke all on function public.enforce_document_scan_job_transition()
  from public, anon, authenticated, service_role;
revoke all on function public.forbid_document_scan_event_mutation()
  from public, anon, authenticated, service_role;
revoke all on function public.protect_document_malware_status()
  from public, anon, authenticated, service_role;
revoke all on function public.document_scan_transition_allowed(text, text)
  from public, anon, authenticated, service_role;
