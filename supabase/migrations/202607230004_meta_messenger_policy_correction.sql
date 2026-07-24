-- Align Messenger permanent-user policies with the repository's canonical,
-- statement-initialized auth.jwt() expression required by the hardening gate.

drop policy if exists require_permanent_user on public.meta_messenger_conversations;
create policy require_permanent_user
  on public.meta_messenger_conversations
  as restrictive
  for all
  to authenticated
  using (coalesce((((select auth.jwt()) ->> 'is_anonymous')::boolean), false) = false)
  with check (coalesce((((select auth.jwt()) ->> 'is_anonymous')::boolean), false) = false);

drop policy if exists require_permanent_user on public.meta_messenger_messages;
create policy require_permanent_user
  on public.meta_messenger_messages
  as restrictive
  for all
  to authenticated
  using (coalesce((((select auth.jwt()) ->> 'is_anonymous')::boolean), false) = false)
  with check (coalesce((((select auth.jwt()) ->> 'is_anonymous')::boolean), false) = false);
