-- Reconcile legacy production grants with the clean-install security model.
-- Public website content remains readable through public.site_content. All legal,
-- intake, matter, calendar, document, evidence, task, and signature records are
-- internal and must not be directly accessible through the anonymous Data API.
-- RLS remains enabled as defense in depth for authenticated access.

revoke all on table public.calendar_connections from anon;
revoke all on table public.conflict_candidates from anon;
revoke all on table public.conflict_checks from anon;
revoke all on table public.conflict_decisions from anon;
revoke all on table public.consultations from anon;
revoke all on table public.contact_relationships from anon;
revoke all on table public.deadline_revisions from anon;
revoke all on table public.deadlines from anon;
revoke all on table public.document_access_events from anon;
revoke all on table public.document_folders from anon;
revoke all on table public.document_generation_jobs from anon;
revoke all on table public.document_shares from anon;
revoke all on table public.document_tag_links from anon;
revoke all on table public.document_tags from anon;
revoke all on table public.document_template_versions from anon;
revoke all on table public.document_templates from anon;
revoke all on table public.engagements from anon;
revoke all on table public.event_attendees from anon;
revoke all on table public.events from anon;
revoke all on table public.evidence_custody_events from anon;
revoke all on table public.evidence_items from anon;
revoke all on table public.intake_conversions from anon;
revoke all on table public.intake_parties from anon;
revoke all on table public.intakes from anon;
revoke all on table public.matter_chronology_events from anon;
revoke all on table public.matter_notes from anon;
revoke all on table public.matter_roles from anon;
revoke all on table public.matter_status_events from anon;
revoke all on table public.matter_team_events from anon;
revoke all on table public.recommendations from anon;
revoke all on table public.referral_attributions from anon;
revoke all on table public.reminder_instances from anon;
revoke all on table public.reminder_rules from anon;
revoke all on table public.signature_requests from anon;
revoke all on table public.task_dependencies from anon;
revoke all on table public.task_status_events from anon;

-- Preserve the deliberate public website read surface and nothing else.
grant select on table public.site_content to anon;
