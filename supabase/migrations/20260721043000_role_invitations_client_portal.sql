-- Role provisioning and the first client-portal release.
--
-- Office users are activated only after signing in with the exact email on a
-- firm invitation. Clients remain outside firm membership entirely and receive
-- only an explicit, revocable grant to a safe matter card and its portal thread.

create table public.firm_invitations (
  id uuid primary key default gen_random_uuid(),
  firm_id uuid not null references public.firms(id) on delete cascade,
  email text not null,
  display_name text,
  role public.membership_role not null,
  workspace_profile public.workspace_profile not null default 'role_default',
  status text not null default 'pending'
    check (status in ('pending', 'accepted', 'revoked', 'expired')),
  expires_at timestamptz not null default (now() + interval '14 days'),
  invited_by uuid references auth.users(id) on delete set null,
  accepted_by uuid references auth.users(id) on delete set null,
  accepted_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint firm_invitations_email_normalized_check
    check (email = lower(btrim(email)) and char_length(email) between 3 and 320),
  constraint firm_invitations_display_name_check
    check (display_name is null or char_length(btrim(display_name)) between 1 and 160),
  constraint firm_invitations_workspace_role_check check (
    workspace_profile = 'role_default'
    or (workspace_profile = 'executive_command_center' and role in ('firm_admin', 'managing_partner', 'partner'))
    or (workspace_profile = 'dan_desk' and role = 'associate')
    or (workspace_profile = 'secretary_quick_desk' and role = 'legal_secretary')
  )
);

create unique index firm_invitations_one_open_email_idx
  on public.firm_invitations (firm_id, email)
  where status = 'pending';
create index firm_invitations_firm_id_idx on public.firm_invitations (firm_id);
create index firm_invitations_invited_by_idx on public.firm_invitations (invited_by);
create index firm_invitations_accepted_by_idx on public.firm_invitations (accepted_by);
create index firm_invitations_email_status_idx on public.firm_invitations (email, status, expires_at);

create trigger firm_invitations_set_updated_at
before update on public.firm_invitations
for each row execute function public.set_updated_at();

alter table public.firm_invitations enable row level security;

create policy firm_invitations_select_admin
  on public.firm_invitations
  for select
  to authenticated
  using (
    public.has_firm_role(
      firm_id,
      array['firm_admin', 'managing_partner']::public.membership_role[]
    )
  );

create policy firm_invitations_insert_admin
  on public.firm_invitations
  for insert
  to authenticated
  with check (
    public.has_firm_role(
      firm_id,
      array['firm_admin', 'managing_partner']::public.membership_role[]
    )
    and (
      role not in ('firm_admin', 'managing_partner', 'partner')
      or public.has_aal2()
    )
  );

create policy firm_invitations_update_admin
  on public.firm_invitations
  for update
  to authenticated
  using (
    public.has_firm_role(
      firm_id,
      array['firm_admin', 'managing_partner']::public.membership_role[]
    )
  )
  with check (
    public.has_firm_role(
      firm_id,
      array['firm_admin', 'managing_partner']::public.membership_role[]
    )
    and (
      role not in ('firm_admin', 'managing_partner', 'partner')
      or public.has_aal2()
    )
  );

create policy require_permanent_user
  on public.firm_invitations
  as restrictive
  for all
  to authenticated
  using (
    coalesce((((select auth.jwt()) ->> 'is_anonymous')::boolean), false) = false
  )
  with check (
    coalesce((((select auth.jwt()) ->> 'is_anonymous')::boolean), false) = false
  );

create or replace function public.claim_firm_invitation()
returns jsonb
language plpgsql
security definer
set search_path = pg_catalog, public
as $$
declare
  caller_id uuid := auth.uid();
  caller_email text := lower(btrim(coalesce(auth.jwt() ->> 'email', '')));
  invitation_record public.firm_invitations%rowtype;
  membership_id uuid;
begin
  if caller_id is null
     or caller_email = ''
     or coalesce((auth.jwt() ->> 'is_anonymous')::boolean, false) then
    return null;
  end if;

  select invitation.*
    into invitation_record
  from public.firm_invitations invitation
  where invitation.email = caller_email
    and invitation.status = 'pending'
    and invitation.expires_at > now()
  order by invitation.created_at
  for update skip locked
  limit 1;

  if invitation_record.id is null then
    return null;
  end if;

  insert into public.profiles (id, display_name)
  values (caller_id, nullif(btrim(invitation_record.display_name), ''))
  on conflict (id) do update
    set display_name = coalesce(public.profiles.display_name, excluded.display_name),
        updated_at = now();

  insert into public.firm_memberships (
    firm_id,
    user_id,
    role,
    workspace_profile,
    status
  ) values (
    invitation_record.firm_id,
    caller_id,
    invitation_record.role,
    invitation_record.workspace_profile,
    'active'
  )
  on conflict (firm_id, user_id) do update
    set role = excluded.role,
        workspace_profile = excluded.workspace_profile,
        status = 'active',
        updated_at = now()
  returning id into membership_id;

  update public.firm_invitations
  set status = 'accepted',
      accepted_by = caller_id,
      accepted_at = now(),
      updated_at = now()
  where id = invitation_record.id;

  return jsonb_build_object(
    'firm_id', invitation_record.firm_id,
    'membership_id', membership_id,
    'role', invitation_record.role,
    'workspace_profile', invitation_record.workspace_profile
  );
end;
$$;

revoke all on function public.claim_firm_invitation() from public, anon;
grant execute on function public.claim_firm_invitation() to authenticated;

create table public.portal_access_grants (
  id uuid primary key default gen_random_uuid(),
  firm_id uuid not null references public.firms(id) on delete cascade,
  matter_id uuid not null,
  email text not null,
  display_name text,
  user_id uuid references auth.users(id) on delete set null,
  status text not null default 'pending'
    check (status in ('pending', 'active', 'revoked')),
  granted_by uuid references auth.users(id) on delete set null,
  claimed_at timestamptz,
  revoked_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint portal_access_grants_matter_firm_fk
    foreign key (matter_id, firm_id)
    references public.matters(id, firm_id)
    on delete cascade,
  constraint portal_access_grants_email_normalized_check
    check (email = lower(btrim(email)) and char_length(email) between 3 and 320),
  constraint portal_access_grants_display_name_check
    check (display_name is null or char_length(btrim(display_name)) between 1 and 160)
);

create unique index portal_access_grants_one_open_email_idx
  on public.portal_access_grants (matter_id, email)
  where status in ('pending', 'active');
create index portal_access_grants_firm_id_idx on public.portal_access_grants (firm_id);
create index portal_access_grants_matter_firm_idx on public.portal_access_grants (matter_id, firm_id);
create index portal_access_grants_user_id_idx on public.portal_access_grants (user_id);
create index portal_access_grants_granted_by_idx on public.portal_access_grants (granted_by);
create index portal_access_grants_email_status_idx on public.portal_access_grants (email, status);

create trigger portal_access_grants_set_updated_at
before update on public.portal_access_grants
for each row execute function public.set_updated_at();

alter table public.portal_access_grants enable row level security;

create policy portal_access_grants_select_client
  on public.portal_access_grants
  for select
  to authenticated
  using (
    status = 'active'
    and user_id = (select auth.uid())
  );

create policy portal_access_grants_select_office
  on public.portal_access_grants
  for select
  to authenticated
  using (public.can_access_matter(matter_id));

create policy portal_access_grants_insert_office
  on public.portal_access_grants
  for insert
  to authenticated
  with check (
    public.can_manage_matter(matter_id)
    and granted_by = (select auth.uid())
    and user_id is null
    and status = 'pending'
  );

create policy portal_access_grants_update_office
  on public.portal_access_grants
  for update
  to authenticated
  using (public.can_manage_matter(matter_id))
  with check (public.can_manage_matter(matter_id));

create policy require_permanent_user
  on public.portal_access_grants
  as restrictive
  for all
  to authenticated
  using (
    coalesce((((select auth.jwt()) ->> 'is_anonymous')::boolean), false) = false
  )
  with check (
    coalesce((((select auth.jwt()) ->> 'is_anonymous')::boolean), false) = false
  );

create or replace function public.claim_portal_access()
returns integer
language plpgsql
security definer
set search_path = pg_catalog, public
as $$
declare
  caller_id uuid := auth.uid();
  caller_email text := lower(btrim(coalesce(auth.jwt() ->> 'email', '')));
  claimed_count integer := 0;
begin
  if caller_id is null
     or caller_email = ''
     or coalesce((auth.jwt() ->> 'is_anonymous')::boolean, false) then
    return 0;
  end if;

  update public.portal_access_grants grant_record
  set user_id = caller_id,
      status = 'active',
      claimed_at = coalesce(grant_record.claimed_at, now()),
      updated_at = now()
  where grant_record.email = caller_email
    and grant_record.status in ('pending', 'active')
    and (grant_record.user_id is null or grant_record.user_id = caller_id);

  get diagnostics claimed_count = row_count;
  return claimed_count;
end;
$$;

revoke all on function public.claim_portal_access() from public, anon;
grant execute on function public.claim_portal_access() to authenticated;

create or replace function public.has_active_portal_grant(p_grant_id uuid)
returns boolean
language sql
stable
security definer
set search_path = pg_catalog, public
as $$
  select auth.uid() is not null
    and coalesce((auth.jwt() ->> 'is_anonymous')::boolean, false) = false
    and exists (
      select 1
      from public.portal_access_grants grant_record
      where grant_record.id = p_grant_id
        and grant_record.user_id = auth.uid()
        and grant_record.status = 'active'
    );
$$;

revoke all on function public.has_active_portal_grant(uuid) from public, anon;
grant execute on function public.has_active_portal_grant(uuid) to authenticated;

create or replace function public.has_portal_matter_access(p_matter_id uuid)
returns boolean
language sql
stable
security definer
set search_path = pg_catalog, public
as $$
  select auth.uid() is not null
    and coalesce((auth.jwt() ->> 'is_anonymous')::boolean, false) = false
    and exists (
      select 1
      from public.portal_access_grants grant_record
      where grant_record.matter_id = p_matter_id
        and grant_record.user_id = auth.uid()
        and grant_record.status = 'active'
    );
$$;

revoke all on function public.has_portal_matter_access(uuid) from public, anon;
grant execute on function public.has_portal_matter_access(uuid) to authenticated;

create table public.portal_matter_cards (
  matter_id uuid not null,
  firm_id uuid not null,
  matter_number text not null,
  title text not null,
  status public.matter_status not null,
  practice_area text,
  updated_at timestamptz not null default now(),
  primary key (matter_id, firm_id),
  constraint portal_matter_cards_matter_firm_fk
    foreign key (matter_id, firm_id)
    references public.matters(id, firm_id)
    on delete cascade
);

alter table public.portal_matter_cards enable row level security;

create policy portal_matter_cards_select_client
  on public.portal_matter_cards
  for select
  to authenticated
  using (public.has_portal_matter_access(matter_id));

create policy portal_matter_cards_select_office
  on public.portal_matter_cards
  for select
  to authenticated
  using (public.can_access_matter(matter_id));

create policy require_permanent_user
  on public.portal_matter_cards
  as restrictive
  for all
  to authenticated
  using (
    coalesce((((select auth.jwt()) ->> 'is_anonymous')::boolean), false) = false
  )
  with check (
    coalesce((((select auth.jwt()) ->> 'is_anonymous')::boolean), false) = false
  );

create schema if not exists private;

create or replace function private.sync_portal_matter_card()
returns trigger
language plpgsql
security definer
set search_path = pg_catalog, public
as $$
begin
  insert into public.portal_matter_cards (
    matter_id,
    firm_id,
    matter_number,
    title,
    status,
    practice_area,
    updated_at
  ) values (
    new.id,
    new.firm_id,
    new.matter_number,
    new.title,
    new.status,
    new.practice_area,
    new.updated_at
  )
  on conflict (matter_id, firm_id) do update
    set matter_number = excluded.matter_number,
        title = excluded.title,
        status = excluded.status,
        practice_area = excluded.practice_area,
        updated_at = excluded.updated_at;

  return new;
end;
$$;

revoke all on function private.sync_portal_matter_card() from public, anon, authenticated;

drop trigger if exists matters_sync_portal_card on public.matters;
create trigger matters_sync_portal_card
after insert or update of firm_id, matter_number, title, status, practice_area, updated_at
on public.matters
for each row execute function private.sync_portal_matter_card();

insert into public.portal_matter_cards (
  matter_id,
  firm_id,
  matter_number,
  title,
  status,
  practice_area,
  updated_at
)
select
  matter.id,
  matter.firm_id,
  matter.matter_number,
  matter.title,
  matter.status,
  matter.practice_area,
  matter.updated_at
from public.matters matter
on conflict (matter_id, firm_id) do update
  set matter_number = excluded.matter_number,
      title = excluded.title,
      status = excluded.status,
      practice_area = excluded.practice_area,
      updated_at = excluded.updated_at;

create table public.portal_messages (
  id uuid primary key default gen_random_uuid(),
  grant_id uuid not null references public.portal_access_grants(id) on delete cascade,
  sender_user_id uuid not null references auth.users(id) on delete restrict,
  sender_kind text not null check (sender_kind in ('client', 'office')),
  body text not null check (char_length(btrim(body)) between 1 and 4000),
  created_at timestamptz not null default now()
);

create index portal_messages_grant_id_created_at_idx
  on public.portal_messages (grant_id, created_at);
create index portal_messages_sender_user_id_idx
  on public.portal_messages (sender_user_id);

alter table public.portal_messages enable row level security;

create policy portal_messages_select_access
  on public.portal_messages
  for select
  to authenticated
  using (
    public.has_active_portal_grant(grant_id)
    or exists (
      select 1
      from public.portal_access_grants grant_record
      where grant_record.id = portal_messages.grant_id
        and public.can_access_matter(grant_record.matter_id)
    )
  );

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
            and public.can_contribute_matter(grant_record.matter_id)
        )
      )
    )
  );

create policy require_permanent_user
  on public.portal_messages
  as restrictive
  for all
  to authenticated
  using (
    coalesce((((select auth.jwt()) ->> 'is_anonymous')::boolean), false) = false
  )
  with check (
    coalesce((((select auth.jwt()) ->> 'is_anonymous')::boolean), false) = false
  );

grant select, insert, update on public.firm_invitations to authenticated;
grant select, insert, update on public.portal_access_grants to authenticated;
grant select on public.portal_matter_cards to authenticated;
grant select, insert on public.portal_messages to authenticated;
