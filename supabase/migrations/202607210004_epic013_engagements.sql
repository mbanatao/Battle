-- EPIC-013: Engagements & Matter Opening
-- Introduces engagements, intake_conversions, extends matters, and matter_status_events

create type public.engagement_status as enum ('draft', 'pending_signature', 'active', 'declined', 'superseded');

create table public.engagements (
  id uuid primary key default gen_random_uuid(),
  firm_id uuid not null references public.firms(id) on delete cascade,
  intake_id uuid references public.intakes(id) on delete set null,
  engagement_type text not null,
  scope_of_work text not null,
  terms_version text not null default 'v1',
  status public.engagement_status not null default 'draft',
  approved_by uuid references auth.users(id) on delete restrict,
  effective_date date,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  row_version bigint not null default 1,
  unique(intake_id, firm_id) -- for Phase 1A/1B one active engagement draft per intake
);

create table public.intake_conversions (
  id uuid primary key default gen_random_uuid(),
  firm_id uuid not null references public.firms(id) on delete cascade,
  intake_id uuid not null unique references public.intakes(id) on delete restrict,
  matter_id uuid not null references public.matters(id) on delete cascade,
  idempotency_key uuid not null unique default gen_random_uuid(),
  created_at timestamptz not null default now()
);

-- Extend matters
alter table public.matters
  add column client_contact_id uuid references public.contacts(id) on delete restrict,
  add column matter_type text,
  add column summary text,
  add column jurisdiction text,
  add column court_agency text,
  add column branch text,
  add column docket_reference text,
  add column originating_lawyer_id uuid references auth.users(id) on delete set null,
  add column billing_arrangement_type text,
  add column close_reason text,
  add column row_version bigint not null default 1;

create table public.matter_status_events (
  id uuid primary key default gen_random_uuid(),
  firm_id uuid not null references public.firms(id) on delete cascade,
  matter_id uuid not null references public.matters(id) on delete cascade,
  old_status public.matter_status,
  new_status public.matter_status not null,
  reason text,
  actor_id uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now()
);

-- Triggers for updated_at and row_version
create trigger engagements_set_updated_at before update on public.engagements for each row execute function public.set_updated_at_and_version();
create trigger matters_set_updated_at before update on public.matters for each row execute function public.set_updated_at_and_version();

-- Audit triggers
create trigger audit_engagements after insert or update or delete on public.engagements for each row execute function public.log_row_change();
create trigger audit_intake_conversions after insert or update or delete on public.intake_conversions for each row execute function public.log_row_change();
create trigger audit_matter_status_events after insert or update or delete on public.matter_status_events for each row execute function public.log_row_change();

-- RLS
alter table public.engagements enable row level security;
alter table public.intake_conversions enable row level security;
alter table public.matter_status_events enable row level security;

-- Engagements RLS
create policy engagements_select on public.engagements for select to authenticated
using (public.has_firm_role(firm_id, array['firm_admin', 'managing_partner', 'partner', 'associate', 'paralegal', 'legal_secretary', 'billing']::public.membership_role[]));

create policy engagements_write on public.engagements for all to authenticated
using (public.has_firm_role(firm_id, array['firm_admin', 'managing_partner', 'partner', 'associate']::public.membership_role[]))
with check (public.has_firm_role(firm_id, array['firm_admin', 'managing_partner', 'partner', 'associate']::public.membership_role[]));

-- Intake Conversions RLS
create policy intake_conversions_select on public.intake_conversions for select to authenticated
using (public.has_firm_role(firm_id, array['firm_admin', 'managing_partner', 'partner', 'associate', 'paralegal', 'legal_secretary', 'billing']::public.membership_role[]));

create policy intake_conversions_write on public.intake_conversions for all to authenticated
using (public.has_firm_role(firm_id, array['firm_admin', 'managing_partner', 'partner']::public.membership_role[]))
with check (public.has_firm_role(firm_id, array['firm_admin', 'managing_partner', 'partner']::public.membership_role[]));

-- Matter Status Events RLS
create policy matter_status_events_select on public.matter_status_events for select to authenticated
using (public.has_firm_role(firm_id, array['firm_admin', 'managing_partner', 'partner', 'associate', 'paralegal', 'legal_secretary', 'billing']::public.membership_role[]));

create policy matter_status_events_write on public.matter_status_events for all to authenticated
using (public.has_firm_role(firm_id, array['firm_admin', 'managing_partner', 'partner']::public.membership_role[]))
with check (public.has_firm_role(firm_id, array['firm_admin', 'managing_partner', 'partner']::public.membership_role[]));

-- Function to convert intake to matter atomically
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
set search_path = public
as $$
declare
  v_matter_id uuid;
begin
  -- Validate intake status
  if not exists(select 1 from public.intakes where id = p_intake_id and firm_id = p_firm_id and status = 'consultation_scheduled') then
    raise exception 'Intake must be in consultation_scheduled status to convert to matter.';
  end if;

  -- Create the matter
  insert into public.matters (firm_id, matter_number, title, status, responsible_lawyer_id, client_contact_id, created_by, opened_at)
  values (p_firm_id, p_matter_number, p_title, 'open', p_responsible_lawyer_id, p_client_contact_id, p_actor_user_id, CURRENT_DATE)
  returning id into v_matter_id;

  -- Log status event
  insert into public.matter_status_events (firm_id, matter_id, old_status, new_status, reason, actor_id)
  values (p_firm_id, v_matter_id, null, 'open', 'Converted from intake', p_actor_user_id);

  -- Add responsible lawyer to team
  insert into public.matter_memberships (firm_id, matter_id, user_id, access_level)
  values (p_firm_id, v_matter_id, p_responsible_lawyer_id, 'manager');

  -- Add actor to team if not the responsible lawyer
  if p_actor_user_id != p_responsible_lawyer_id then
    insert into public.matter_memberships (firm_id, matter_id, user_id, access_level)
    values (p_firm_id, v_matter_id, p_actor_user_id, 'manager')
    on conflict do nothing;
  end if;

  -- Create intake conversion record
  insert into public.intake_conversions (firm_id, intake_id, matter_id)
  values (p_firm_id, p_intake_id, v_matter_id);

  -- Update intake status
  update public.intakes set status = 'converted' where id = p_intake_id;

  return v_matter_id;
end;
$$;

revoke all on function public.convert_intake_to_matter(uuid, uuid, uuid, text, text, uuid, uuid) from public;
grant execute on function public.convert_intake_to_matter(uuid, uuid, uuid, text, text, uuid, uuid) to authenticated;
