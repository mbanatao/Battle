-- Phase 1A structured intake conversion.
-- Implements INT-001, INT-002 and INT-008 for the inquiry-to-intake boundary.
-- Conflict review, referral attribution, engagement and matter numbering remain separate gates.

create type public.intake_status as enum (
  'new',
  'triage',
  'awaiting_information',
  'ready_for_conflict_check',
  'conflict_review',
  'cleared',
  'conditional',
  'conflicted',
  'deferred',
  'engagement_pending',
  'approved',
  'converted',
  'declined',
  'closed'
);

create type public.intake_urgency as enum ('routine', 'time_sensitive', 'urgent');

create table public.intakes (
  id uuid primary key default gen_random_uuid(),
  firm_id uuid not null references public.firms(id) on delete cascade,
  source_inquiry_id uuid not null,
  intake_reference text not null default (
    'INT-' || upper(encode(extensions.gen_random_bytes(8), 'hex'))
  ),
  prospective_client_contact_id uuid not null,
  summary text not null check (char_length(summary) between 20 and 5000),
  jurisdiction text not null check (char_length(jurisdiction) between 2 and 200),
  urgency public.intake_urgency not null,
  status public.intake_status not null default 'new',
  owner_user_id uuid not null references auth.users(id) on delete restrict,
  owner_display_name text not null check (char_length(owner_display_name) between 2 and 180),
  missing_information text[] not null default '{}'::text[]
    check (cardinality(missing_information) <= 20),
  source_channel text not null default 'public_inquiry'
    check (source_channel = 'public_inquiry'),
  creation_request_id uuid not null,
  created_by uuid not null references auth.users(id) on delete restrict,
  row_version integer not null default 1 check (row_version > 0),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (id, firm_id),
  unique (firm_id, intake_reference),
  unique (source_inquiry_id),
  unique (creation_request_id),
  constraint intakes_reference_format_check
    check (intake_reference ~ '^INT-[0-9A-F]{16}$'),
  foreign key (source_inquiry_id, firm_id)
    references public.inquiries(id, firm_id) on delete restrict,
  foreign key (prospective_client_contact_id, firm_id)
    references public.contacts(id, firm_id) on delete restrict
);

create index intakes_firm_status_created_idx
  on public.intakes(firm_id, status, created_at desc);
create index intakes_firm_owner_status_idx
  on public.intakes(firm_id, owner_user_id, status);

create table public.intake_parties (
  id uuid primary key default gen_random_uuid(),
  firm_id uuid not null references public.firms(id) on delete cascade,
  intake_id uuid not null,
  contact_id uuid not null,
  proposed_role text not null check (char_length(proposed_role) between 2 and 100),
  is_adverse boolean not null default false,
  relationship_note text check (
    relationship_note is null or char_length(relationship_note) <= 1000
  ),
  created_by uuid not null references auth.users(id) on delete restrict,
  created_at timestamptz not null default now(),
  unique (intake_id, contact_id, proposed_role),
  foreign key (intake_id, firm_id)
    references public.intakes(id, firm_id) on delete cascade,
  foreign key (contact_id, firm_id)
    references public.contacts(id, firm_id) on delete restrict
);

create index intake_parties_firm_intake_idx on public.intake_parties(firm_id, intake_id);
create index intake_parties_firm_contact_idx on public.intake_parties(firm_id, contact_id);

create table public.intake_conversions (
  id uuid primary key default gen_random_uuid(),
  firm_id uuid not null references public.firms(id) on delete cascade,
  inquiry_id uuid not null,
  intake_id uuid not null,
  idempotency_key uuid not null,
  request_id uuid not null,
  created_by uuid not null references auth.users(id) on delete restrict,
  created_at timestamptz not null default now(),
  unique (firm_id, idempotency_key),
  unique (inquiry_id),
  unique (intake_id),
  unique (request_id),
  foreign key (inquiry_id, firm_id)
    references public.inquiries(id, firm_id) on delete restrict,
  foreign key (intake_id, firm_id)
    references public.intakes(id, firm_id) on delete restrict
);

create or replace function public.validate_intake_owner()
returns trigger
language plpgsql
security invoker
set search_path = ''
as $$
begin
  if not exists (
    select 1
    from public.firm_memberships as memberships
    where memberships.firm_id = new.firm_id
      and memberships.user_id = new.owner_user_id
      and memberships.status = 'active'
      and memberships.role in (
        'firm_admin',
        'managing_partner',
        'partner',
        'associate',
        'paralegal',
        'legal_secretary'
      )
  ) then
    raise exception using
      errcode = '23514',
      message = 'Intake owner must be active intake staff in the same firm.';
  end if;

  return new;
end;
$$;

revoke execute on function public.validate_intake_owner() from public, anon, authenticated;

create trigger intakes_validate_owner
before insert or update of owner_user_id, firm_id on public.intakes
for each row execute function public.validate_intake_owner();

create or replace function public.protect_intake_record()
returns trigger
language plpgsql
security invoker
set search_path = ''
as $$
begin
  if new.firm_id is distinct from old.firm_id
     or new.source_inquiry_id is distinct from old.source_inquiry_id
     or new.intake_reference is distinct from old.intake_reference
     or new.prospective_client_contact_id is distinct from old.prospective_client_contact_id
     or new.source_channel is distinct from old.source_channel
     or new.creation_request_id is distinct from old.creation_request_id
     or new.created_by is distinct from old.created_by
     or new.created_at is distinct from old.created_at then
    raise exception using
      errcode = '23514',
      message = 'Intake conversion identity fields are immutable.';
  end if;

  if new.status is distinct from old.status and not (
    (old.status = 'new' and new.status = 'triage')
    or (old.status = 'triage' and new.status in ('awaiting_information', 'ready_for_conflict_check'))
    or (old.status = 'awaiting_information' and new.status in ('triage', 'ready_for_conflict_check'))
    or (old.status = 'ready_for_conflict_check' and new.status = 'conflict_review')
    or (old.status = 'conflict_review' and new.status in ('cleared', 'conditional', 'conflicted', 'deferred'))
    or (old.status in ('cleared', 'conditional') and new.status = 'engagement_pending')
    or (old.status = 'engagement_pending' and new.status = 'approved')
    or (old.status = 'approved' and new.status = 'converted')
    or (old.status not in ('converted', 'closed') and new.status in ('declined', 'closed'))
  ) then
    raise exception using
      errcode = '23514',
      message = 'Invalid intake status transition.';
  end if;

  new.row_version := old.row_version + 1;
  new.updated_at := clock_timestamp();
  return new;
end;
$$;

revoke execute on function public.protect_intake_record() from public, anon, authenticated;

create trigger intakes_protect_record
before update on public.intakes
for each row execute function public.protect_intake_record();

alter table public.intakes enable row level security;
alter table public.intake_parties enable row level security;
alter table public.intake_conversions enable row level security;

create policy intakes_select_intake_team on public.intakes
for select to authenticated
using (
  public.has_firm_role(
    firm_id,
    array[
      'firm_admin',
      'managing_partner',
      'partner',
      'associate',
      'paralegal',
      'legal_secretary'
    ]::public.membership_role[]
  )
);

create policy intake_parties_select_intake_team on public.intake_parties
for select to authenticated
using (
  public.has_firm_role(
    firm_id,
    array[
      'firm_admin',
      'managing_partner',
      'partner',
      'associate',
      'paralegal',
      'legal_secretary'
    ]::public.membership_role[]
  )
);

create policy intake_conversions_select_intake_team on public.intake_conversions
for select to authenticated
using (
  public.has_firm_role(
    firm_id,
    array[
      'firm_admin',
      'managing_partner',
      'partner',
      'associate',
      'paralegal',
      'legal_secretary'
    ]::public.membership_role[]
  )
);

revoke all on public.intakes, public.intake_parties, public.intake_conversions
  from anon, authenticated;
grant select on public.intakes, public.intake_parties, public.intake_conversions
  to authenticated;

create or replace function public.create_intake_from_inquiry(
  p_inquiry_id uuid,
  p_summary text,
  p_jurisdiction text,
  p_urgency public.intake_urgency,
  p_missing_information text[],
  p_parties jsonb,
  p_idempotency_key uuid,
  p_request_id uuid
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_actor_id uuid := auth.uid();
  v_firm_id uuid;
  v_full_name text;
  v_email text;
  v_phone text;
  v_inquiry_status public.inquiry_status;
  v_public_reference text;
  v_owner_display_name text;
  v_prospect_contact_id uuid;
  v_intake_id uuid;
  v_intake_reference text;
  v_existing_intake_id uuid;
  v_existing_inquiry_id uuid;
  v_existing_intake_reference text;
  v_existing_public_reference text;
  v_missing_item text;
  v_missing_items text[] := '{}'::text[];
  v_party jsonb;
  v_party_contact_id uuid;
  v_party_email text;
  v_party_phone text;
  v_party_alias text;
  v_party_relationship_note text;
begin
  if v_actor_id is null
     or p_inquiry_id is null
     or p_idempotency_key is null
     or p_request_id is null
     or p_summary is null
     or char_length(trim(p_summary)) not between 20 and 5000
     or p_jurisdiction is null
     or char_length(trim(p_jurisdiction)) not between 2 and 200
     or p_urgency is null
     or p_parties is null
     or jsonb_typeof(p_parties) <> 'array'
     or jsonb_array_length(p_parties) > 20
     or cardinality(coalesce(p_missing_information, '{}'::text[])) > 20 then
    raise exception using errcode = '22023', message = 'Invalid structured intake input.';
  end if;

  foreach v_missing_item in array coalesce(p_missing_information, '{}'::text[])
  loop
    if v_missing_item is null
       or char_length(trim(v_missing_item)) not between 2 and 200 then
      raise exception using errcode = '22023', message = 'Invalid missing-information item.';
    end if;
    v_missing_items := array_append(v_missing_items, trim(v_missing_item));
  end loop;

  select inquiries.firm_id,
         inquiries.full_name,
         inquiries.email,
         inquiries.phone,
         inquiries.status,
         inquiries.public_reference,
         case
           when char_length(trim(coalesce(profiles.display_name, ''))) between 2 and 180
             then trim(profiles.display_name)
           else 'Assigned office staff'
         end
  into v_firm_id,
       v_full_name,
       v_email,
       v_phone,
       v_inquiry_status,
       v_public_reference,
       v_owner_display_name
  from public.inquiries as inquiries
  join public.firms as firms
    on firms.id = inquiries.firm_id
   and firms.status = 'active'
  join public.firm_memberships as memberships
    on memberships.firm_id = inquiries.firm_id
   and memberships.user_id = v_actor_id
   and memberships.status = 'active'
   and memberships.role in (
     'firm_admin',
     'managing_partner',
     'partner',
     'associate',
     'paralegal',
     'legal_secretary'
   )
  left join public.profiles as profiles on profiles.id = v_actor_id
  where inquiries.id = p_inquiry_id;

  if v_firm_id is null then
    raise exception using errcode = '42501', message = 'Inquiry is not available.';
  end if;

  perform pg_advisory_xact_lock(
    hashtextextended(v_firm_id::text || ':intake:' || p_inquiry_id::text, 0)
  );

  select conversions.inquiry_id,
         conversions.intake_id,
         intakes.intake_reference,
         inquiries.public_reference
  into v_existing_inquiry_id,
       v_existing_intake_id,
       v_existing_intake_reference,
       v_existing_public_reference
  from public.intake_conversions as conversions
  join public.intakes as intakes
    on intakes.id = conversions.intake_id
   and intakes.firm_id = conversions.firm_id
  join public.inquiries as inquiries
    on inquiries.id = conversions.inquiry_id
   and inquiries.firm_id = conversions.firm_id
  where conversions.firm_id = v_firm_id
    and conversions.idempotency_key = p_idempotency_key;

  if v_existing_intake_id is not null then
    if v_existing_inquiry_id is distinct from p_inquiry_id then
      raise exception using
        errcode = '22023',
        message = 'Idempotency key is already bound to another inquiry.';
    end if;

    return jsonb_build_object(
      'status', 'created',
      'intake_id', v_existing_intake_id,
      'intake_reference', v_existing_intake_reference,
      'public_reference', v_existing_public_reference,
      'replayed', true
    );
  end if;

  select conversions.intake_id,
         intakes.intake_reference,
         inquiries.public_reference
  into v_existing_intake_id,
       v_existing_intake_reference,
       v_existing_public_reference
  from public.intake_conversions as conversions
  join public.intakes as intakes
    on intakes.id = conversions.intake_id
   and intakes.firm_id = conversions.firm_id
  join public.inquiries as inquiries
    on inquiries.id = conversions.inquiry_id
   and inquiries.firm_id = conversions.firm_id
  where conversions.firm_id = v_firm_id
    and conversions.inquiry_id = p_inquiry_id;

  if v_existing_intake_id is not null then
    return jsonb_build_object(
      'status', 'created',
      'intake_id', v_existing_intake_id,
      'intake_reference', v_existing_intake_reference,
      'public_reference', v_existing_public_reference,
      'replayed', true
    );
  end if;

  select inquiries.status
  into v_inquiry_status
  from public.inquiries as inquiries
  where inquiries.id = p_inquiry_id
    and inquiries.firm_id = v_firm_id
  for update;

  if v_inquiry_status not in ('new', 'reviewing') then
    raise exception using errcode = '23514', message = 'Inquiry cannot be converted in its current state.';
  end if;

  insert into public.contacts (
    firm_id,
    contact_type,
    display_name,
    email,
    phone,
    created_by
  ) values (
    v_firm_id,
    'person',
    trim(v_full_name),
    lower(trim(v_email)),
    nullif(trim(v_phone), ''),
    v_actor_id
  ) returning id into v_prospect_contact_id;

  insert into public.intakes (
    firm_id,
    source_inquiry_id,
    prospective_client_contact_id,
    summary,
    jurisdiction,
    urgency,
    owner_user_id,
    owner_display_name,
    missing_information,
    creation_request_id,
    created_by
  ) values (
    v_firm_id,
    p_inquiry_id,
    v_prospect_contact_id,
    trim(p_summary),
    trim(p_jurisdiction),
    p_urgency,
    v_actor_id,
    v_owner_display_name,
    v_missing_items,
    p_request_id,
    v_actor_id
  ) returning id, intake_reference into v_intake_id, v_intake_reference;

  insert into public.intake_parties (
    firm_id,
    intake_id,
    contact_id,
    proposed_role,
    is_adverse,
    created_by
  ) values (
    v_firm_id,
    v_intake_id,
    v_prospect_contact_id,
    'prospective_client',
    false,
    v_actor_id
  );

  for v_party in select value from jsonb_array_elements(p_parties)
  loop
    if jsonb_typeof(v_party) <> 'object'
       or exists (
         select 1
         from jsonb_object_keys(v_party) as keys(key)
         where keys.key not in (
           'contact_type',
           'display_name',
           'email',
           'phone',
           'alias',
           'proposed_role',
           'is_adverse',
           'relationship_note'
         )
       )
       or coalesce(v_party ->> 'contact_type', '') not in ('person', 'organization')
       or char_length(trim(coalesce(v_party ->> 'display_name', ''))) not between 2 and 240
       or char_length(trim(coalesce(v_party ->> 'proposed_role', ''))) not between 2 and 100
       or jsonb_typeof(v_party -> 'is_adverse') is distinct from 'boolean'
       or char_length(coalesce(trim(v_party ->> 'email'), '')) > 254
       or (
         nullif(trim(v_party ->> 'email'), '') is not null
         and trim(v_party ->> 'email') !~* '^[^[:space:]@]+@[^[:space:]@]+\.[^[:space:]@]+$'
       )
       or char_length(coalesce(trim(v_party ->> 'phone'), '')) > 40
       or (
         nullif(trim(v_party ->> 'alias'), '') is not null
         and char_length(trim(v_party ->> 'alias')) not between 2 and 240
       )
       or char_length(coalesce(trim(v_party ->> 'relationship_note'), '')) > 1000 then
      raise exception using errcode = '22023', message = 'Invalid intake party.';
    end if;

    v_party_email := nullif(lower(trim(v_party ->> 'email')), '');
    v_party_phone := nullif(trim(v_party ->> 'phone'), '');
    v_party_alias := nullif(trim(v_party ->> 'alias'), '');
    v_party_relationship_note := nullif(trim(v_party ->> 'relationship_note'), '');

    insert into public.contacts (
      firm_id,
      contact_type,
      display_name,
      email,
      phone,
      created_by
    ) values (
      v_firm_id,
      (v_party ->> 'contact_type')::public.contact_type,
      trim(v_party ->> 'display_name'),
      v_party_email,
      v_party_phone,
      v_actor_id
    ) returning id into v_party_contact_id;

    if v_party_alias is not null then
      insert into public.contact_aliases (firm_id, contact_id, alias)
      values (v_firm_id, v_party_contact_id, v_party_alias);
    end if;

    insert into public.intake_parties (
      firm_id,
      intake_id,
      contact_id,
      proposed_role,
      is_adverse,
      relationship_note,
      created_by
    ) values (
      v_firm_id,
      v_intake_id,
      v_party_contact_id,
      trim(v_party ->> 'proposed_role'),
      (v_party ->> 'is_adverse')::boolean,
      v_party_relationship_note,
      v_actor_id
    );
  end loop;

  insert into public.intake_conversions (
    firm_id,
    inquiry_id,
    intake_id,
    idempotency_key,
    request_id,
    created_by
  ) values (
    v_firm_id,
    p_inquiry_id,
    v_intake_id,
    p_idempotency_key,
    p_request_id,
    v_actor_id
  );

  update public.inquiries
  set
    status = case when status = 'new' then 'reviewing' else status end,
    assigned_to = v_actor_id
  where id = p_inquiry_id
    and firm_id = v_firm_id;

  return jsonb_build_object(
    'status', 'created',
    'intake_id', v_intake_id,
    'intake_reference', v_intake_reference,
    'public_reference', v_public_reference,
    'replayed', false
  );
end;
$$;

revoke execute on function public.create_intake_from_inquiry(
  uuid, text, text, public.intake_urgency, text[], jsonb, uuid, uuid
) from public, anon, authenticated;
grant execute on function public.create_intake_from_inquiry(
  uuid, text, text, public.intake_urgency, text[], jsonb, uuid, uuid
) to authenticated;

create or replace function public.log_intake_conversion()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_intake_reference text;
begin
  select intakes.intake_reference
  into v_intake_reference
  from public.intakes as intakes
  where intakes.id = new.intake_id
    and intakes.firm_id = new.firm_id;

  insert into public.audit_events (
    firm_id,
    actor_user_id,
    event_type,
    entity_table,
    entity_id,
    metadata
  ) values (
    new.firm_id,
    new.created_by,
    'intake.created',
    'intakes',
    new.intake_id,
    jsonb_build_object(
      'request_id', new.request_id,
      'source_inquiry_id', new.inquiry_id,
      'intake_reference', v_intake_reference
    )
  );

  return new;
end;
$$;

revoke execute on function public.log_intake_conversion() from public, anon, authenticated;

create trigger intake_conversions_log_created
after insert on public.intake_conversions
for each row execute function public.log_intake_conversion();

create trigger audit_intakes
after insert or update or delete on public.intakes
for each row execute function public.log_row_change();

create trigger audit_intake_parties
after insert or update or delete on public.intake_parties
for each row execute function public.log_row_change();

comment on table public.intakes is
  'Structured prospective-client intakes linked to immutable public inquiries.';
comment on column public.intakes.intake_reference is
  'Random internal intake reference. It is separate from the public inquiry reference and is not a matter number.';
comment on table public.intake_conversions is
  'Immutable idempotency and correlation records for transactional inquiry conversion.';
