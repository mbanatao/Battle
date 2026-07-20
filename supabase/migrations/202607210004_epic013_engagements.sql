-- EPIC-013: Engagements & Matter Opening
-- Introduces engagements, intake conversions, matter lifecycle fields, and
-- a tenant-safe atomic intake-to-matter conversion.

create type public.engagement_status as enum (
  'draft',
  'pending_signature',
  'active',
  'declined',
  'superseded'
);

create table public.engagements (
  id uuid primary key default gen_random_uuid(),
  firm_id uuid not null references public.firms(id) on delete cascade,
  intake_id uuid,
  engagement_type text not null check (char_length(engagement_type) between 2 and 120),
  scope_of_work text not null check (char_length(scope_of_work) between 5 and 10000),
  terms_version text not null default 'v1',
  status public.engagement_status not null default 'draft',
  approved_by uuid references auth.users(id) on delete restrict,
  effective_date date,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  row_version bigint not null default 1,
  unique (id, firm_id),
  foreign key (intake_id, firm_id) references public.intakes(id, firm_id) on delete restrict
);

create unique index engagements_one_current_per_intake_idx
  on public.engagements (firm_id, intake_id)
  where intake_id is not null and status not in ('declined', 'superseded');

create table public.intake_conversions (
  id uuid primary key default gen_random_uuid(),
  firm_id uuid not null references public.firms(id) on delete cascade,
  intake_id uuid not null,
  matter_id uuid not null,
  idempotency_key uuid not null unique default gen_random_uuid(),
  created_at timestamptz not null default now(),
  unique (firm_id, intake_id),
  unique (firm_id, matter_id),
  foreign key (intake_id, firm_id) references public.intakes(id, firm_id) on delete restrict,
  foreign key (matter_id, firm_id) references public.matters(id, firm_id) on delete cascade
);

alter table public.matters
  add column if not exists client_contact_id uuid,
  add column if not exists matter_type text,
  add column if not exists summary text,
  add column if not exists jurisdiction text,
  add column if not exists court_agency text,
  add column if not exists branch text,
  add column if not exists docket_reference text,
  add column if not exists originating_lawyer_id uuid references auth.users(id) on delete set null,
  add column if not exists billing_arrangement_type text,
  add column if not exists close_reason text,
  add column if not exists row_version bigint not null default 1;

alter table public.matters
  add constraint matters_client_contact_firm_fk
  foreign key (client_contact_id, firm_id)
  references public.contacts(id, firm_id)
  on delete restrict;

create table public.matter_status_events (
  id uuid primary key default gen_random_uuid(),
  firm_id uuid not null references public.firms(id) on delete cascade,
  matter_id uuid not null,
  old_status public.matter_status,
  new_status public.matter_status not null,
  reason text,
  actor_id uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  foreign key (matter_id, firm_id) references public.matters(id, firm_id) on delete cascade
);

drop trigger if exists matters_set_updated_at on public.matters;
create trigger matters_set_updated_at
before update on public.matters
for each row execute function public.set_updated_at_and_version();

create trigger engagements_set_updated_at
before update on public.engagements
for each row execute function public.set_updated_at_and_version();

create trigger audit_engagements
after insert or update or delete on public.engagements
for each row execute function public.log_row_change();

create trigger audit_intake_conversions
after insert or update or delete on public.intake_conversions
for each row execute function public.log_row_change();

create trigger audit_matter_status_events
after insert or update or delete on public.matter_status_events
for each row execute function public.log_row_change();

alter table public.engagements enable row level security;
alter table public.intake_conversions enable row level security;
alter table public.matter_status_events enable row level security;

create policy engagements_select on public.engagements
for select to authenticated
using (
  public.has_firm_role(
    firm_id,
    array['firm_admin','managing_partner','partner','associate','paralegal','legal_secretary','billing']::public.membership_role[]
  )
);

create policy engagements_write on public.engagements
for all to authenticated
using (
  public.has_firm_role(
    firm_id,
    array['firm_admin','managing_partner','partner','associate']::public.membership_role[]
  )
)
with check (
  public.has_firm_role(
    firm_id,
    array['firm_admin','managing_partner','partner','associate']::public.membership_role[]
  )
);

create policy intake_conversions_select on public.intake_conversions
for select to authenticated
using (
  public.has_firm_role(
    firm_id,
    array['firm_admin','managing_partner','partner','associate','paralegal','legal_secretary','billing']::public.membership_role[]
  )
);

create policy matter_status_events_select on public.matter_status_events
for select to authenticated
using (public.can_access_matter(matter_id));

create policy matter_status_events_insert on public.matter_status_events
for insert to authenticated
with check (public.can_manage_matter(matter_id));

grant select, insert, update, delete on public.engagements to authenticated;
grant select on public.intake_conversions to authenticated;
grant select, insert on public.matter_status_events to authenticated;

create or replace function public.convert_intake_to_matter(
  p_firm_id uuid,
  p_intake_id uuid,
  p_actor_user_id uuid,
  p_matter_number text,
  p_title text,
  p_responsible_lawyer_id uuid,
  p_client_contact_id uuid
)
returns uuid
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_matter_id uuid;
  v_existing_matter_id uuid;
begin
  if auth.uid() is null or auth.uid() <> p_actor_user_id then
    raise exception 'Actor identity mismatch';
  end if;

  if not public.has_firm_role(
    p_firm_id,
    array['firm_admin','managing_partner','partner']::public.membership_role[]
  ) then
    raise exception 'Not authorized to open a matter';
  end if;

  perform 1
  from public.intakes
  where id = p_intake_id and firm_id = p_firm_id
  for update;

  if not found then
    raise exception 'Intake not found';
  end if;

  select matter_id into v_existing_matter_id
  from public.intake_conversions
  where firm_id = p_firm_id and intake_id = p_intake_id;

  if v_existing_matter_id is not null then
    return v_existing_matter_id;
  end if;

  if not exists (
    select 1
    from public.intakes
    where id = p_intake_id
      and firm_id = p_firm_id
      and status = 'consultation_scheduled'
  ) then
    raise exception 'Intake must be consultation_scheduled before conversion';
  end if;

  if not exists (
    select 1
    from public.firm_memberships
    where firm_id = p_firm_id
      and user_id = p_responsible_lawyer_id
      and status = 'active'
      and role in ('firm_admin','managing_partner','partner','associate')
  ) then
    raise exception 'Responsible lawyer is not an active lawyer in this firm';
  end if;

  if not exists (
    select 1
    from public.contacts
    where id = p_client_contact_id and firm_id = p_firm_id
  ) then
    raise exception 'Client contact does not belong to this firm';
  end if;

  insert into public.matters (
    firm_id,
    matter_number,
    title,
    status,
    responsible_lawyer_id,
    client_contact_id,
    originating_lawyer_id,
    created_by,
    opened_at
  ) values (
    p_firm_id,
    p_matter_number,
    p_title,
    'open',
    p_responsible_lawyer_id,
    p_client_contact_id,
    p_actor_user_id,
    p_actor_user_id,
    current_date
  )
  returning id into v_matter_id;

  insert into public.matter_status_events (
    firm_id,
    matter_id,
    old_status,
    new_status,
    reason,
    actor_id
  ) values (
    p_firm_id,
    v_matter_id,
    null,
    'open',
    'Converted from intake',
    p_actor_user_id
  );

  insert into public.matter_memberships (firm_id, matter_id, user_id, access_level)
  values (p_firm_id, v_matter_id, p_responsible_lawyer_id, 'manager')
  on conflict (matter_id, user_id) do update set access_level = 'manager';

  if p_actor_user_id <> p_responsible_lawyer_id then
    insert into public.matter_memberships (firm_id, matter_id, user_id, access_level)
    values (p_firm_id, v_matter_id, p_actor_user_id, 'manager')
    on conflict (matter_id, user_id) do nothing;
  end if;

  insert into public.intake_conversions (firm_id, intake_id, matter_id)
  values (p_firm_id, p_intake_id, v_matter_id);

  update public.intakes
  set status = 'converted'
  where id = p_intake_id and firm_id = p_firm_id;

  return v_matter_id;
end;
$$;

revoke all on function public.convert_intake_to_matter(uuid, uuid, uuid, text, text, uuid, uuid) from public;
revoke all on function public.convert_intake_to_matter(uuid, uuid, uuid, text, text, uuid, uuid) from anon;
grant execute on function public.convert_intake_to_matter(uuid, uuid, uuid, text, text, uuid, uuid) to authenticated;
