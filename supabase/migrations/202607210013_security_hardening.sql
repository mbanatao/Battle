-- Security hardening for internal BatallaOS RPC and helper functions.
-- Public inquiry/consultation submission functions remain intentionally public.

create or replace function public.is_firm_member(p_firm_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select auth.uid() is not null
    and (auth.jwt() ->> 'is_anonymous') is distinct from 'true'
    and exists (
      select 1
      from public.firm_memberships fm
      where fm.firm_id = p_firm_id
        and fm.user_id = auth.uid()
        and fm.status = 'active'
    );
$$;

create or replace function public.has_firm_role(
  p_firm_id uuid,
  p_roles public.membership_role[]
)
returns boolean
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select auth.uid() is not null
    and (auth.jwt() ->> 'is_anonymous') is distinct from 'true'
    and exists (
      select 1
      from public.firm_memberships fm
      where fm.firm_id = p_firm_id
        and fm.user_id = auth.uid()
        and fm.status = 'active'
        and fm.role = any(p_roles)
    );
$$;

create or replace function public.can_access_matter(p_matter_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select auth.uid() is not null
    and (auth.jwt() ->> 'is_anonymous') is distinct from 'true'
    and exists (
      select 1
      from public.matters m
      where m.id = p_matter_id
        and public.is_firm_member(m.firm_id)
        and (
          public.has_firm_role(
            m.firm_id,
            array['firm_admin','managing_partner','partner']::public.membership_role[]
          )
          or m.responsible_lawyer_id = auth.uid()
          or exists (
            select 1
            from public.matter_memberships mm
            where mm.matter_id = m.id
              and mm.firm_id = m.firm_id
              and mm.user_id = auth.uid()
          )
        )
    );
$$;

create or replace function public.can_contribute_matter(p_matter_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select auth.uid() is not null
    and (auth.jwt() ->> 'is_anonymous') is distinct from 'true'
    and exists (
      select 1
      from public.matters m
      where m.id = p_matter_id
        and public.is_firm_member(m.firm_id)
        and (
          public.has_firm_role(
            m.firm_id,
            array['firm_admin','managing_partner','partner']::public.membership_role[]
          )
          or m.responsible_lawyer_id = auth.uid()
          or exists (
            select 1
            from public.matter_memberships mm
            where mm.matter_id = m.id
              and mm.firm_id = m.firm_id
              and mm.user_id = auth.uid()
              and mm.access_level in ('contributor','manager')
          )
        )
    );
$$;

create or replace function public.can_manage_matter(p_matter_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select auth.uid() is not null
    and (auth.jwt() ->> 'is_anonymous') is distinct from 'true'
    and exists (
      select 1
      from public.matters m
      where m.id = p_matter_id
        and public.is_firm_member(m.firm_id)
        and (
          public.has_firm_role(
            m.firm_id,
            array['firm_admin','managing_partner','partner']::public.membership_role[]
          )
          or m.responsible_lawyer_id = auth.uid()
          or exists (
            select 1
            from public.matter_memberships mm
            where mm.matter_id = m.id
              and mm.firm_id = m.firm_id
              and mm.user_id = auth.uid()
              and mm.access_level = 'manager'
          )
        )
    );
$$;

create or replace function public.has_matter_access(p_matter_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select public.can_access_matter(p_matter_id);
$$;

create or replace function public.convert_inquiry_to_intake(
  p_firm_id uuid,
  p_inquiry_id uuid,
  p_actor_user_id uuid
)
returns uuid
language plpgsql
security definer
set search_path = public, extensions, pg_temp
as $$
declare
  v_intake_id uuid;
  v_intake_ref text;
begin
  if auth.uid() is null
     or (auth.jwt() ->> 'is_anonymous') = 'true'
     or auth.uid() <> p_actor_user_id then
    raise exception 'Actor identity mismatch';
  end if;

  if not public.has_firm_role(
    p_firm_id,
    array['firm_admin','managing_partner','partner','associate','paralegal','legal_secretary']::public.membership_role[]
  ) then
    raise exception 'Not authorized to convert inquiries for this firm';
  end if;

  perform 1
  from public.inquiries
  where id = p_inquiry_id
    and firm_id = p_firm_id
    and status in ('new','reviewing')
  for update;

  if not found then
    raise exception 'Inquiry not found or cannot be converted';
  end if;

  select id into v_intake_id
  from public.intakes
  where inquiry_id = p_inquiry_id
    and firm_id = p_firm_id;

  if v_intake_id is not null then
    return v_intake_id;
  end if;

  v_intake_ref := 'INT-' || to_char(now(), 'YYYYMMDD') || '-' || upper(encode(gen_random_bytes(4), 'hex'));

  insert into public.intakes (
    firm_id,
    inquiry_id,
    intake_reference,
    created_by,
    owner_id
  ) values (
    p_firm_id,
    p_inquiry_id,
    v_intake_ref,
    p_actor_user_id,
    p_actor_user_id
  )
  returning id into v_intake_id;

  update public.inquiries
  set status = 'reviewing'
  where id = p_inquiry_id
    and firm_id = p_firm_id
    and status = 'new';

  return v_intake_id;
end;
$$;

create or replace function public.execute_conflict_search(
  p_firm_id uuid,
  p_intake_id uuid,
  p_actor_user_id uuid
)
returns uuid
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_check_id uuid;
  v_party record;
begin
  if auth.uid() is null
     or (auth.jwt() ->> 'is_anonymous') = 'true'
     or auth.uid() <> p_actor_user_id then
    raise exception 'Actor identity mismatch';
  end if;

  if not public.has_firm_role(
    p_firm_id,
    array['firm_admin','managing_partner','partner','associate','paralegal','legal_secretary']::public.membership_role[]
  ) then
    raise exception 'Not authorized to run conflict searches for this firm';
  end if;

  perform 1
  from public.intakes
  where id = p_intake_id
    and firm_id = p_firm_id
    and status in ('pending','conflict_review')
  for update;

  if not found then
    raise exception 'Intake not found or conflict review is no longer open';
  end if;

  select id into v_check_id
  from public.conflict_checks
  where intake_id = p_intake_id
    and firm_id = p_firm_id
  for update;

  if v_check_id is null then
    insert into public.conflict_checks (
      firm_id,
      intake_id,
      requested_by,
      status
    ) values (
      p_firm_id,
      p_intake_id,
      p_actor_user_id,
      'completed'
    )
    returning id into v_check_id;
  else
    update public.conflict_checks
    set status = 'completed',
        requested_by = p_actor_user_id,
        search_version = search_version + 1
    where id = v_check_id
      and firm_id = p_firm_id;

    delete from public.conflict_candidates
    where check_id = v_check_id
      and firm_id = p_firm_id;
  end if;

  for v_party in
    select ip.contact_id, c.display_name
    from public.intake_parties ip
    join public.contacts c
      on c.id = ip.contact_id
     and c.firm_id = ip.firm_id
    where ip.intake_id = p_intake_id
      and ip.firm_id = p_firm_id
  loop
    insert into public.conflict_candidates (
      firm_id,
      check_id,
      matched_contact_id,
      score,
      match_reasons,
      snapshot
    )
    select
      p_firm_id,
      v_check_id,
      candidate.id,
      case when lower(candidate.display_name) = lower(v_party.display_name) then 1.0 else 0.8 end,
      case
        when lower(candidate.display_name) = lower(v_party.display_name) then 'Exact name match found in existing firm contacts'
        else 'Partial name match found in existing firm contacts'
      end,
      jsonb_build_object(
        'searched_name', v_party.display_name,
        'matched_name', candidate.display_name,
        'search_version', (select search_version from public.conflict_checks where id = v_check_id)
      )
    from public.contacts candidate
    where candidate.firm_id = p_firm_id
      and candidate.id <> v_party.contact_id
      and candidate.display_name ilike '%' || v_party.display_name || '%'
    limit 10;
  end loop;

  return v_check_id;
end;
$$;

create or replace function public.update_deadline_concurrently(
  p_firm_id uuid,
  p_deadline_id uuid,
  p_expected_version bigint,
  p_title text,
  p_due_date timestamptz,
  p_reason text,
  p_actor_user_id uuid
)
returns boolean
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_current_version bigint;
  v_old_due_date timestamptz;
  v_matter_id uuid;
begin
  if auth.uid() is null
     or (auth.jwt() ->> 'is_anonymous') = 'true'
     or auth.uid() <> p_actor_user_id then
    raise exception 'Actor identity mismatch';
  end if;

  select row_version, due_date, matter_id
  into v_current_version, v_old_due_date, v_matter_id
  from public.deadlines
  where id = p_deadline_id
    and firm_id = p_firm_id
  for update;

  if not found then
    raise exception 'Deadline not found';
  end if;

  if not public.can_contribute_matter(v_matter_id) then
    raise exception 'Not authorized to update this deadline';
  end if;

  if v_current_version <> p_expected_version then
    raise exception 'Concurrent modification detected. Refresh and try again.';
  end if;

  if char_length(trim(p_title)) < 2 or char_length(trim(p_reason)) < 5 then
    raise exception 'A valid title and revision reason are required';
  end if;

  update public.deadlines
  set title = p_title,
      due_date = p_due_date
  where id = p_deadline_id
    and firm_id = p_firm_id;

  if v_old_due_date is distinct from p_due_date then
    insert into public.deadline_revisions (
      firm_id,
      deadline_id,
      old_due_date,
      new_due_date,
      reason,
      actor_id
    ) values (
      p_firm_id,
      p_deadline_id,
      v_old_due_date,
      p_due_date,
      p_reason,
      p_actor_user_id
    );
  end if;

  return true;
end;
$$;

revoke all on function public.is_firm_member(uuid) from public, anon;
revoke all on function public.has_firm_role(uuid, public.membership_role[]) from public, anon;
revoke all on function public.can_access_matter(uuid) from public, anon;
revoke all on function public.can_contribute_matter(uuid) from public, anon;
revoke all on function public.can_manage_matter(uuid) from public, anon;
revoke all on function public.has_matter_access(uuid) from public, anon;
revoke all on function public.can_access_matter_document_path(text) from public, anon;
revoke all on function public.can_contribute_matter_document_path(text) from public, anon;
revoke all on function public.can_manage_matter_document_path(text) from public, anon;
revoke all on function public.matter_id_from_document_path(text) from public, anon;
revoke all on function public.firm_id_from_document_path(text) from public, anon;
revoke all on function public.has_aal2() from public, anon;

grant execute on function public.is_firm_member(uuid) to authenticated;
grant execute on function public.has_firm_role(uuid, public.membership_role[]) to authenticated;
grant execute on function public.can_access_matter(uuid) to authenticated;
grant execute on function public.can_contribute_matter(uuid) to authenticated;
grant execute on function public.can_manage_matter(uuid) to authenticated;
grant execute on function public.has_matter_access(uuid) to authenticated;
grant execute on function public.can_access_matter_document_path(text) to authenticated;
grant execute on function public.can_contribute_matter_document_path(text) to authenticated;
grant execute on function public.can_manage_matter_document_path(text) to authenticated;
grant execute on function public.matter_id_from_document_path(text) to authenticated;
grant execute on function public.firm_id_from_document_path(text) to authenticated;
grant execute on function public.has_aal2() to authenticated;

revoke all on function public.convert_inquiry_to_intake(uuid, uuid, uuid) from public, anon;
revoke all on function public.execute_conflict_search(uuid, uuid, uuid) from public, anon;
revoke all on function public.update_deadline_concurrently(uuid, uuid, bigint, text, timestamptz, text, uuid) from public, anon;
revoke all on function public.convert_intake_to_matter(uuid, uuid, uuid, text, text, uuid, uuid) from public, anon;
revoke all on function public.update_task_concurrently(uuid, uuid, bigint, text, text, public.task_status, public.task_priority, uuid, timestamptz, uuid) from public, anon;

grant execute on function public.convert_inquiry_to_intake(uuid, uuid, uuid) to authenticated;
grant execute on function public.execute_conflict_search(uuid, uuid, uuid) to authenticated;
grant execute on function public.update_deadline_concurrently(uuid, uuid, bigint, text, timestamptz, text, uuid) to authenticated;
grant execute on function public.convert_intake_to_matter(uuid, uuid, uuid, text, text, uuid, uuid) to authenticated;
grant execute on function public.update_task_concurrently(uuid, uuid, bigint, text, text, public.task_status, public.task_priority, uuid, timestamptz, uuid) to authenticated;

revoke all on function public.handle_new_auth_user() from public, anon, authenticated;
revoke all on function public.log_row_change() from public, anon, authenticated;
revoke all on function public.set_updated_at() from public, anon, authenticated;
revoke all on function public.set_updated_at_and_version() from public, anon, authenticated;
revoke all on function public.prevent_double_booking() from public, anon, authenticated;
