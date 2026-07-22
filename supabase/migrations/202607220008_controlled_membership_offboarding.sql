-- Controlled office offboarding boundary.
--
-- Membership status is the immediate application authorization switch. Every
-- protected office request resolves an active membership and matter/storage RLS
-- helpers require active membership. This RPC adds an attributed AAL2-only path
-- for suspension/restoration and keeps the audit event in the same transaction.

create or replace function public.set_firm_membership_status(
  p_membership_id uuid,
  p_status public.membership_status,
  p_reason text
)
returns table (
  membership_id uuid,
  target_user_id uuid,
  previous_status public.membership_status,
  current_status public.membership_status
)
language plpgsql
security definer
set search_path = pg_catalog, public
as $$
declare
  v_actor_id uuid := auth.uid();
  v_membership public.firm_memberships%rowtype;
  v_reason text := trim(p_reason);
  v_active_privileged integer;
begin
  if v_actor_id is null
     or coalesce(((auth.jwt() ->> 'is_anonymous')::boolean), false) then
    raise exception 'Permanent office authentication is required'
      using errcode = 'insufficient_privilege';
  end if;

  if not public.has_aal2() then
    raise exception 'An MFA-verified session is required'
      using errcode = 'insufficient_privilege';
  end if;

  if p_status not in ('active'::public.membership_status, 'disabled'::public.membership_status) then
    raise exception 'Membership status must be active or disabled'
      using errcode = 'check_violation';
  end if;

  if char_length(v_reason) not between 5 and 500 then
    raise exception 'A reason between 5 and 500 characters is required'
      using errcode = 'check_violation';
  end if;

  select membership_record.*
    into v_membership
  from public.firm_memberships membership_record
  where membership_record.id = p_membership_id
  for update;

  if not found
     or not public.has_firm_role(
       v_membership.firm_id,
       array['firm_admin'::public.membership_role, 'managing_partner'::public.membership_role]
     ) then
    raise exception 'Firm administration access is required'
      using errcode = 'insufficient_privilege';
  end if;

  if v_membership.user_id = v_actor_id and p_status = 'disabled'::public.membership_status then
    raise exception 'You cannot disable your own office membership'
      using errcode = 'check_violation';
  end if;

  if v_membership.status = p_status then
    return query
    select v_membership.id, v_membership.user_id, v_membership.status, v_membership.status;
    return;
  end if;

  if p_status = 'disabled'::public.membership_status
     and v_membership.role in ('firm_admin'::public.membership_role, 'managing_partner'::public.membership_role) then
    select count(*)::integer
      into v_active_privileged
    from public.firm_memberships membership_record
    where membership_record.firm_id = v_membership.firm_id
      and membership_record.status = 'active'::public.membership_status
      and membership_record.role in (
        'firm_admin'::public.membership_role,
        'managing_partner'::public.membership_role
      );

    if v_active_privileged <= 1 then
      raise exception 'The final active firm administrator or managing partner cannot be disabled'
        using errcode = 'check_violation';
    end if;
  end if;

  update public.firm_memberships membership_record
  set
    status = p_status,
    updated_at = now()
  where membership_record.id = v_membership.id;

  insert into public.audit_events (
    firm_id,
    actor_user_id,
    event_type,
    entity_table,
    entity_id,
    metadata
  ) values (
    v_membership.firm_id,
    v_actor_id,
    case
      when p_status = 'disabled'::public.membership_status then 'firm_membership.disabled'
      else 'firm_membership.restored'
    end,
    'firm_memberships',
    v_membership.id,
    jsonb_build_object(
      'target_user_id', v_membership.user_id,
      'role', v_membership.role,
      'previous_status', v_membership.status,
      'current_status', p_status,
      'reason', v_reason
    )
  );

  return query
  select v_membership.id, v_membership.user_id, v_membership.status, p_status;
end;
$$;

revoke all on function public.set_firm_membership_status(uuid, public.membership_status, text)
  from public, anon, authenticated, service_role;
grant execute on function public.set_firm_membership_status(uuid, public.membership_status, text)
  to authenticated;
