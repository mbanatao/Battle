-- Authenticated office users may revoke access, but cannot rewrite invitation
-- identity, role, workspace, matter, or claimant columns through the Data API.

revoke update on public.firm_invitations from authenticated;
grant update (status) on public.firm_invitations to authenticated;

drop policy if exists firm_invitations_update_admin
  on public.firm_invitations;

create policy firm_invitations_update_admin
  on public.firm_invitations
  for update
  to authenticated
  using (
    status = 'pending'
    and public.has_firm_role(
      firm_id,
      array['firm_admin', 'managing_partner']::public.membership_role[]
    )
  )
  with check (
    status = 'revoked'
    and accepted_by is null
    and accepted_at is null
    and public.has_firm_role(
      firm_id,
      array['firm_admin', 'managing_partner']::public.membership_role[]
    )
  );

revoke update on public.portal_access_grants from authenticated;
grant update (status, revoked_at) on public.portal_access_grants to authenticated;

drop policy if exists portal_access_grants_update_office
  on public.portal_access_grants;

create policy portal_access_grants_update_office
  on public.portal_access_grants
  for update
  to authenticated
  using (
    status in ('pending', 'active')
    and public.can_manage_matter(matter_id)
  )
  with check (
    status = 'revoked'
    and revoked_at is not null
    and public.can_manage_matter(matter_id)
  );
