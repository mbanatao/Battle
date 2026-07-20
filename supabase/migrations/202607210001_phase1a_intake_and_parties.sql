-- Phase 1A: Staff Intake Detail & Party Capture
-- Introduces internal intakes, parties, referral attributions, and contact relationships.

create type public.intake_status as enum ('pending', 'conflict_review', 'cleared', 'rejected');

create table public.intakes (
  id uuid primary key default gen_random_uuid(),
  firm_id uuid not null references public.firms(id) on delete cascade,
  inquiry_id uuid references public.inquiries(id) on delete set null,
  intake_reference text not null,
  summary text,
  urgency text check (urgency in ('standard', 'high', 'urgent')),
  jurisdiction text,
  status public.intake_status not null default 'pending',
  owner_id uuid references auth.users(id) on delete set null,
  referral_channel text,
  created_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  row_version bigint not null default 1,
  unique(id, firm_id),
  unique(firm_id, intake_reference),
  unique(inquiry_id)
);

create index intakes_firm_status_idx on public.intakes(firm_id, status, created_at desc);

create table public.intake_parties (
  id uuid primary key default gen_random_uuid(),
  firm_id uuid not null references public.firms(id) on delete cascade,
  intake_id uuid not null,
  contact_id uuid not null,
  proposed_role text not null check (char_length(proposed_role) between 2 and 100),
  is_adverse boolean not null default false,
  relationship_note text,
  created_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  row_version bigint not null default 1,
  unique(intake_id, contact_id, proposed_role),
  foreign key (intake_id, firm_id) references public.intakes(id, firm_id) on delete cascade,
  foreign key (contact_id, firm_id) references public.contacts(id, firm_id) on delete restrict
);

create table public.referral_attributions (
  id uuid primary key default gen_random_uuid(),
  firm_id uuid not null references public.firms(id) on delete cascade,
  intake_id uuid,
  contact_id uuid,
  inquiry_id uuid,
  referred_by_contact_id uuid,
  channel text not null check (char_length(channel) between 2 and 100),
  provenance text,
  confidentiality text not null default 'standard' check (confidentiality in ('standard', 'restricted', 'highly_restricted')),
  follow_up_status text not null default 'pending' check (follow_up_status in ('pending', 'acknowledged', 'rewarded', 'closed')),
  created_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  row_version bigint not null default 1,
  foreign key (intake_id, firm_id) references public.intakes(id, firm_id) on delete cascade,
  foreign key (contact_id, firm_id) references public.contacts(id, firm_id) on delete cascade,
  foreign key (referred_by_contact_id, firm_id) references public.contacts(id, firm_id) on delete set null,
  foreign key (inquiry_id, firm_id) references public.inquiries(id, firm_id) on delete cascade
);

create table public.contact_relationships (
  id uuid primary key default gen_random_uuid(),
  firm_id uuid not null references public.firms(id) on delete cascade,
  source_contact_id uuid not null,
  target_contact_id uuid not null,
  relationship_type text not null check (char_length(relationship_type) between 2 and 100),
  start_date date,
  end_date date,
  notes text,
  visibility_scope text not null default 'firm' check (visibility_scope in ('firm', 'restricted')),
  created_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  row_version bigint not null default 1,
  unique(source_contact_id, target_contact_id, relationship_type),
  check (source_contact_id != target_contact_id),
  foreign key (source_contact_id, firm_id) references public.contacts(id, firm_id) on delete cascade,
  foreign key (target_contact_id, firm_id) references public.contacts(id, firm_id) on delete cascade
);

-- Triggers for updated_at and row_version
create or replace function public.set_updated_at_and_version()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  new.row_version = coalesce(old.row_version, 0) + 1;
  return new;
end;
$$;

create trigger intakes_set_updated_at before update on public.intakes for each row execute function public.set_updated_at_and_version();
create trigger intake_parties_set_updated_at before update on public.intake_parties for each row execute function public.set_updated_at_and_version();
create trigger referral_attributions_set_updated_at before update on public.referral_attributions for each row execute function public.set_updated_at_and_version();
create trigger contact_relationships_set_updated_at before update on public.contact_relationships for each row execute function public.set_updated_at_and_version();

-- Audit triggers
create trigger audit_intakes after insert or update or delete on public.intakes for each row execute function public.log_row_change();
create trigger audit_intake_parties after insert or update or delete on public.intake_parties for each row execute function public.log_row_change();
create trigger audit_referral_attributions after insert or update or delete on public.referral_attributions for each row execute function public.log_row_change();
create trigger audit_contact_relationships after insert or update or delete on public.contact_relationships for each row execute function public.log_row_change();

-- RLS
alter table public.intakes enable row level security;
alter table public.intake_parties enable row level security;
alter table public.referral_attributions enable row level security;
alter table public.contact_relationships enable row level security;

-- Intakes RLS
create policy intakes_select on public.intakes
for select to authenticated
using (
  public.has_firm_role(
    firm_id,
    array['firm_admin', 'managing_partner', 'partner', 'associate', 'paralegal', 'legal_secretary', 'billing']::public.membership_role[]
  )
);

create policy intakes_write on public.intakes
for all to authenticated
using (
  public.has_firm_role(
    firm_id,
    array['firm_admin', 'managing_partner', 'partner', 'associate', 'paralegal', 'legal_secretary']::public.membership_role[]
  )
)
with check (
  public.has_firm_role(
    firm_id,
    array['firm_admin', 'managing_partner', 'partner', 'associate', 'paralegal', 'legal_secretary']::public.membership_role[]
  )
);

-- Intake Parties RLS
create policy intake_parties_select on public.intake_parties
for select to authenticated
using (
  public.has_firm_role(
    firm_id,
    array['firm_admin', 'managing_partner', 'partner', 'associate', 'paralegal', 'legal_secretary', 'billing']::public.membership_role[]
  )
);

create policy intake_parties_write on public.intake_parties
for all to authenticated
using (
  public.has_firm_role(
    firm_id,
    array['firm_admin', 'managing_partner', 'partner', 'associate', 'paralegal', 'legal_secretary']::public.membership_role[]
  )
)
with check (
  public.has_firm_role(
    firm_id,
    array['firm_admin', 'managing_partner', 'partner', 'associate', 'paralegal', 'legal_secretary']::public.membership_role[]
  )
);

-- Referral Attributions RLS
create policy referral_attributions_select on public.referral_attributions
for select to authenticated
using (
  public.has_firm_role(
    firm_id,
    array['firm_admin', 'managing_partner', 'partner', 'associate', 'paralegal', 'legal_secretary', 'billing']::public.membership_role[]
  )
);

create policy referral_attributions_write on public.referral_attributions
for all to authenticated
using (
  public.has_firm_role(
    firm_id,
    array['firm_admin', 'managing_partner', 'partner', 'associate', 'paralegal', 'legal_secretary']::public.membership_role[]
  )
)
with check (
  public.has_firm_role(
    firm_id,
    array['firm_admin', 'managing_partner', 'partner', 'associate', 'paralegal', 'legal_secretary']::public.membership_role[]
  )
);

-- Contact Relationships RLS
create policy contact_relationships_select on public.contact_relationships
for select to authenticated
using (
  public.has_firm_role(
    firm_id,
    array['firm_admin', 'managing_partner', 'partner', 'associate', 'paralegal', 'legal_secretary', 'billing']::public.membership_role[]
  )
);

create policy contact_relationships_write on public.contact_relationships
for all to authenticated
using (
  public.has_firm_role(
    firm_id,
    array['firm_admin', 'managing_partner', 'partner', 'associate', 'paralegal', 'legal_secretary']::public.membership_role[]
  )
)
with check (
  public.has_firm_role(
    firm_id,
    array['firm_admin', 'managing_partner', 'partner', 'associate', 'paralegal', 'legal_secretary']::public.membership_role[]
  )
);

-- Helper function to safely convert inquiry to intake
create or replace function public.convert_inquiry_to_intake(
  p_firm_id uuid,
  p_inquiry_id uuid,
  p_actor_user_id uuid
)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_intake_id uuid;
  v_intake_ref text;
begin
  -- Check if an intake already exists for this inquiry
  select id into v_intake_id from public.intakes where inquiry_id = p_inquiry_id and firm_id = p_firm_id;
  if v_intake_id is not null then
    return v_intake_id;
  end if;

  -- Verify inquiry exists and is in 'new' or 'reviewing' status
  if not exists (select 1 from public.inquiries where id = p_inquiry_id and firm_id = p_firm_id and status in ('new', 'reviewing')) then
    raise exception 'Inquiry not found or cannot be converted';
  end if;

  -- Generate intake reference (e.g., INT-20260721-ABCD)
  v_intake_ref := 'INT-' || to_char(now(), 'YYYYMMDD') || '-' || upper(encode(extensions.gen_random_bytes(2), 'hex'));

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
  ) returning id into v_intake_id;

  update public.inquiries
  set status = 'reviewing'
  where id = p_inquiry_id and firm_id = p_firm_id and status = 'new';

  return v_intake_id;
end;
$$;

revoke all on function public.convert_inquiry_to_intake(uuid, uuid, uuid) from public;
grant execute on function public.convert_inquiry_to_intake(uuid, uuid, uuid) to authenticated;
