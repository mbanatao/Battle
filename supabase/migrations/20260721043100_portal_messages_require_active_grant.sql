-- Keep both client and office portal messages bound to an active grant.

drop policy if exists portal_messages_insert_access
  on public.portal_messages;

create policy portal_messages_insert_access
  on public.portal_messages
  for insert
  to authenticated
  with check (
    sender_user_id = (select auth.uid())
    and (
      (
        sender_kind = 'client'
        and public.has_active_portal_grant(grant_id)
      )
      or (
        sender_kind = 'office'
        and exists (
          select 1
          from public.portal_access_grants grant_record
          where grant_record.id = portal_messages.grant_id
            and grant_record.status = 'active'
            and public.can_contribute_matter(grant_record.matter_id)
        )
      )
    )
  );
