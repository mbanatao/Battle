-- Hardening follow-up for Meta Messenger intake.
-- Covers every public foreign key with a non-partial leading index and aligns
-- permanent-user policies with the repository-wide restrictive ALL contract.

create index meta_messenger_conversations_assigned_to_fk_idx
  on public.meta_messenger_conversations (assigned_to)
  where assigned_to is not null;

-- The database-hardening gate intentionally requires a non-partial covering
-- index, even though converted conversations are the only rows with this value.
drop index if exists public.meta_messenger_conversations_inquiry_idx;
create index meta_messenger_conversations_inquiry_fk_idx
  on public.meta_messenger_conversations (formal_inquiry_id, firm_id);

create index meta_messenger_messages_conversation_fk_idx
  on public.meta_messenger_messages (conversation_id, firm_id);
create index meta_messenger_messages_created_by_fk_idx
  on public.meta_messenger_messages (created_by)
  where created_by is not null;
create index meta_messenger_messages_approved_by_fk_idx
  on public.meta_messenger_messages (approved_by)
  where approved_by is not null;

-- The hardening test excludes partial indexes when checking FK coverage. Replace
-- the actor indexes with non-partial variants so their single-column foreign
-- keys are covered exactly.
drop index if exists public.meta_messenger_conversations_assigned_to_fk_idx;
create index meta_messenger_conversations_assigned_to_fk_idx
  on public.meta_messenger_conversations (assigned_to);

drop index if exists public.meta_messenger_messages_created_by_fk_idx;
create index meta_messenger_messages_created_by_fk_idx
  on public.meta_messenger_messages (created_by);

drop index if exists public.meta_messenger_messages_approved_by_fk_idx;
create index meta_messenger_messages_approved_by_fk_idx
  on public.meta_messenger_messages (approved_by);

drop policy if exists require_permanent_user on public.meta_messenger_conversations;
create policy require_permanent_user
  on public.meta_messenger_conversations
  as restrictive
  for all
  to authenticated
  using (coalesce((select ((auth.jwt() ->> 'is_anonymous')::boolean)), false) = false)
  with check (coalesce((select ((auth.jwt() ->> 'is_anonymous')::boolean)), false) = false);

drop policy if exists require_permanent_user on public.meta_messenger_messages;
create policy require_permanent_user
  on public.meta_messenger_messages
  as restrictive
  for all
  to authenticated
  using (coalesce((select ((auth.jwt() ->> 'is_anonymous')::boolean)), false) = false)
  with check (coalesce((select ((auth.jwt() ->> 'is_anonymous')::boolean)), false) = false);

-- Trusted webhook tests and controlled server diagnostics may read the records;
-- writes still occur only through guarded SECURITY DEFINER functions.
grant select on public.meta_messenger_conversations to service_role;
grant select on public.meta_messenger_messages to service_role;
