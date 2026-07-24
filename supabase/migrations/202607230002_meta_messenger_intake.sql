-- Facebook Messenger intake for BatallaOS.
--
-- Messenger events enter Battle directly. Battle remains the system of record;
-- no consent or missing contact detail is fabricated. The webhook boundary uses
-- service_role only through controlled SECURITY DEFINER RPCs. Office staff read
-- firm-scoped conversations through RLS and may convert a conversation to the
-- existing immutable inquiry workflow only after explicit Messenger consent.

alter type public.needs_review_source add value if not exists 'messenger';

create type public.meta_messenger_conversation_status as enum (
  'new',
  'awaiting_details',
  'ready_for_review',
  'converted',
  'spam',
  'closed'
);

create type public.meta_messenger_consent_status as enum (
  'not_requested',
  'requested',
  'confirmed',
  'declined'
);

create type public.meta_messenger_message_direction as enum ('inbound', 'outbound');
create type public.meta_messenger_message_type as enum ('text', 'attachment', 'postback', 'system');
create type public.meta_messenger_message_status as enum (
  'received',
  'sent',
  'delivered',
  'read',
  'failed'
);

create table public.meta_messenger_conversations (
  id uuid primary key default gen_random_uuid(),
  firm_id uuid not null references public.firms(id) on delete cascade,
  page_id text not null check (char_length(trim(page_id)) between 2 and 100),
  sender_key_hash text not null check (sender_key_hash ~ '^[0-9a-f]{64}$'),
  display_label text not null default 'Messenger contact'
    check (char_length(trim(display_label)) between 2 and 150),
  status public.meta_messenger_conversation_status not null default 'new',
  consent_status public.meta_messenger_consent_status not null default 'not_requested',
  consent_recorded_at timestamptz,
  assigned_to uuid references auth.users(id) on delete set null,
  formal_inquiry_id uuid,
  unread_count integer not null default 0 check (unread_count between 0 and 1000000),
  last_message_at timestamptz not null,
  auto_ack_sent_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  row_version bigint not null default 1 check (row_version > 0),
  unique (id, firm_id),
  unique (firm_id, page_id, sender_key_hash),
  foreign key (formal_inquiry_id, firm_id)
    references public.inquiries(id, firm_id) on delete set null,
  check (
    (consent_status = 'confirmed' and consent_recorded_at is not null)
    or (consent_status <> 'confirmed')
  ),
  check (status <> 'converted' or formal_inquiry_id is not null)
);

create index meta_messenger_conversations_queue_idx
  on public.meta_messenger_conversations (firm_id, status, last_message_at desc);
create index meta_messenger_conversations_assignee_idx
  on public.meta_messenger_conversations (firm_id, assigned_to, status)
  where assigned_to is not null;
create index meta_messenger_conversations_inquiry_idx
  on public.meta_messenger_conversations (formal_inquiry_id)
  where formal_inquiry_id is not null;

create table private.meta_messenger_identities (
  conversation_id uuid primary key,
  firm_id uuid not null,
  page_id text not null,
  sender_key_hash text not null check (sender_key_hash ~ '^[0-9a-f]{64}$'),
  sender_psid text not null check (char_length(trim(sender_psid)) between 2 and 200),
  created_at timestamptz not null default now(),
  unique (firm_id, page_id, sender_key_hash),
  unique (firm_id, page_id, sender_psid),
  foreign key (conversation_id, firm_id)
    references public.meta_messenger_conversations(id, firm_id) on delete cascade
);

create table public.meta_messenger_messages (
  id uuid primary key default gen_random_uuid(),
  firm_id uuid not null references public.firms(id) on delete cascade,
  conversation_id uuid not null,
  provider_message_id text not null
    check (char_length(trim(provider_message_id)) between 2 and 300),
  direction public.meta_messenger_message_direction not null,
  message_type public.meta_messenger_message_type not null,
  status public.meta_messenger_message_status not null,
  body text check (body is null or char_length(body) <= 5000),
  provider_timestamp timestamptz not null,
  request_id uuid not null,
  idempotency_key text not null check (char_length(idempotency_key) between 8 and 300),
  created_by uuid references auth.users(id) on delete set null,
  approved_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  unique (firm_id, provider_message_id),
  unique (firm_id, idempotency_key),
  foreign key (conversation_id, firm_id)
    references public.meta_messenger_conversations(id, firm_id) on delete cascade
);

create index meta_messenger_messages_conversation_idx
  on public.meta_messenger_messages (conversation_id, provider_timestamp, id);
create index meta_messenger_messages_firm_time_idx
  on public.meta_messenger_messages (firm_id, provider_timestamp desc);

create table private.meta_messenger_events (
  id uuid primary key default gen_random_uuid(),
  firm_id uuid not null references public.firms(id) on delete cascade,
  page_id text not null,
  event_key text not null check (char_length(event_key) between 8 and 350),
  event_type text not null check (char_length(event_type) between 2 and 80),
  payload_hash text not null check (payload_hash ~ '^[0-9a-f]{64}$'),
  provider_timestamp timestamptz not null,
  request_id uuid not null,
  processing_status text not null default 'received'
    check (processing_status in ('received', 'processed', 'ignored', 'failed')),
  error_reference text check (error_reference is null or char_length(error_reference) <= 120),
  received_at timestamptz not null default now(),
  processed_at timestamptz,
  unique (firm_id, page_id, event_key)
);

create index meta_messenger_events_status_idx
  on private.meta_messenger_events (processing_status, received_at);

alter table public.meta_messenger_conversations enable row level security;
alter table public.meta_messenger_messages enable row level security;
alter table private.meta_messenger_identities enable row level security;
alter table private.meta_messenger_events enable row level security;

revoke all on public.meta_messenger_conversations from public, anon, authenticated;
revoke all on public.meta_messenger_messages from public, anon, authenticated;
revoke all on private.meta_messenger_identities from public, anon, authenticated;
revoke all on private.meta_messenger_events from public, anon, authenticated;

grant select on public.meta_messenger_conversations to authenticated;
grant select on public.meta_messenger_messages to authenticated;
grant select, insert, update on private.meta_messenger_identities to service_role;
grant select, insert, update on private.meta_messenger_events to service_role;

create policy meta_messenger_conversations_select_member
  on public.meta_messenger_conversations
  for select to authenticated
  using (public.is_firm_member(firm_id));

create policy meta_messenger_messages_select_member
  on public.meta_messenger_messages
  for select to authenticated
  using (public.is_firm_member(firm_id));

create policy require_permanent_user
  on public.meta_messenger_conversations
  as restrictive
  for select to authenticated
  using (coalesce((((select auth.jwt()) ->> 'is_anonymous')::boolean), false) = false);

create policy require_permanent_user
  on public.meta_messenger_messages
  as restrictive
  for select to authenticated
  using (coalesce((((select auth.jwt()) ->> 'is_anonymous')::boolean), false) = false);

create trigger meta_messenger_conversations_set_updated_at_and_version
  before update on public.meta_messenger_conversations
  for each row execute function public.set_updated_at_and_version();

create or replace function public.guard_meta_messenger_write()
returns trigger
language plpgsql
set search_path = pg_catalog
as $$
begin
  if coalesce(current_setting('app.meta_messenger_write', true), '') <> 'allowed' then
    raise exception 'Messenger records may only change through the controlled integration service'
      using errcode = 'insufficient_privilege';
  end if;

  if tg_op = 'DELETE' then
    raise exception 'Messenger records cannot be deleted'
      using errcode = 'check_violation';
  end if;

  return new;
end;
$$;

revoke all on function public.guard_meta_messenger_write() from public;

create trigger meta_messenger_conversations_guard
  before insert or update or delete on public.meta_messenger_conversations
  for each row execute function public.guard_meta_messenger_write();
create trigger meta_messenger_messages_guard
  before insert or update or delete on public.meta_messenger_messages
  for each row execute function public.guard_meta_messenger_write();
create trigger meta_messenger_identities_guard
  before insert or update or delete on private.meta_messenger_identities
  for each row execute function public.guard_meta_messenger_write();
create trigger meta_messenger_events_guard
  before insert or update or delete on private.meta_messenger_events
  for each row execute function public.guard_meta_messenger_write();

create or replace function public.can_manage_meta_messenger(p_firm_id uuid)
returns boolean
language sql
stable
security definer
set search_path = pg_catalog, public
as $$
  select public.has_firm_role(
    p_firm_id,
    array[
      'firm_admin','managing_partner','partner','associate','paralegal','legal_secretary'
    ]::public.membership_role[]
  );
$$;

revoke all on function public.can_manage_meta_messenger(uuid)
  from public, anon, authenticated, service_role;

create or replace function public.ingest_meta_messenger_message(
  p_firm_slug text,
  p_page_id text,
  p_sender_psid text,
  p_sender_key_hash text,
  p_event_key text,
  p_event_type text,
  p_provider_message_id text,
  p_message_type public.meta_messenger_message_type,
  p_body text,
  p_provider_timestamp timestamptz,
  p_payload_hash text,
  p_request_id uuid,
  p_consent_reply text default null
)
returns jsonb
language plpgsql
security definer
set search_path = pg_catalog, public, private
as $$
declare
  v_firm_id uuid;
  v_conversation_id uuid;
  v_message_id uuid;
  v_new_conversation boolean := false;
  v_should_auto_ack boolean := false;
  v_event_id uuid;
  v_consent public.meta_messenger_consent_status;
begin
  if p_firm_slug is null
     or p_page_id is null
     or char_length(trim(p_page_id)) not between 2 and 100
     or p_sender_psid is null
     or char_length(trim(p_sender_psid)) not between 2 and 200
     or p_sender_key_hash !~ '^[0-9a-f]{64}$'
     or p_event_key is null
     or char_length(p_event_key) not between 8 and 350
     or p_event_type is null
     or char_length(p_event_type) not between 2 and 80
     or p_provider_message_id is null
     or char_length(p_provider_message_id) not between 2 and 300
     or p_payload_hash !~ '^[0-9a-f]{64}$'
     or p_provider_timestamp is null
     or p_request_id is null
     or (p_body is not null and char_length(p_body) > 5000)
     or (p_consent_reply is not null and p_consent_reply not in ('yes', 'no')) then
    raise exception 'Invalid Messenger event'
      using errcode = 'invalid_parameter_value';
  end if;

  select id into v_firm_id
  from public.firms
  where slug = p_firm_slug and status = 'active';

  if v_firm_id is null then
    raise exception 'Configured firm was not found'
      using errcode = 'invalid_parameter_value';
  end if;

  perform set_config('app.meta_messenger_write', 'allowed', true);

  insert into private.meta_messenger_events (
    firm_id, page_id, event_key, event_type, payload_hash,
    provider_timestamp, request_id, processing_status
  ) values (
    v_firm_id, trim(p_page_id), p_event_key, p_event_type, p_payload_hash,
    p_provider_timestamp, p_request_id, 'received'
  )
  on conflict (firm_id, page_id, event_key) do nothing
  returning id into v_event_id;

  if v_event_id is null then
    return jsonb_build_object('status', 'duplicate');
  end if;

  select conversation_id into v_conversation_id
  from private.meta_messenger_identities
  where firm_id = v_firm_id
    and page_id = trim(p_page_id)
    and sender_key_hash = p_sender_key_hash;

  if v_conversation_id is null then
    insert into public.meta_messenger_conversations (
      firm_id, page_id, sender_key_hash, last_message_at, unread_count
    ) values (
      v_firm_id, trim(p_page_id), p_sender_key_hash, p_provider_timestamp, 0
    ) returning id into v_conversation_id;

    insert into private.meta_messenger_identities (
      conversation_id, firm_id, page_id, sender_key_hash, sender_psid
    ) values (
      v_conversation_id, v_firm_id, trim(p_page_id), p_sender_key_hash, trim(p_sender_psid)
    );

    v_new_conversation := true;
  end if;

  insert into public.meta_messenger_messages (
    firm_id, conversation_id, provider_message_id, direction,
    message_type, status, body, provider_timestamp, request_id,
    idempotency_key
  ) values (
    v_firm_id, v_conversation_id, trim(p_provider_message_id), 'inbound',
    p_message_type, 'received', nullif(p_body, ''), p_provider_timestamp,
    p_request_id, 'meta-inbound:' || p_provider_message_id
  )
  on conflict (firm_id, provider_message_id) do nothing
  returning id into v_message_id;

  if v_message_id is null then
    update private.meta_messenger_events
    set processing_status = 'processed', processed_at = clock_timestamp()
    where id = v_event_id;

    return jsonb_build_object(
      'status', 'duplicate',
      'conversation_id', v_conversation_id
    );
  end if;

  select consent_status into v_consent
  from public.meta_messenger_conversations
  where id = v_conversation_id
  for update;

  if v_consent = 'requested' and p_consent_reply = 'yes' then
    v_consent := 'confirmed';
  elsif v_consent = 'requested' and p_consent_reply = 'no' then
    v_consent := 'declined';
  end if;

  update public.meta_messenger_conversations
  set
    last_message_at = greatest(last_message_at, p_provider_timestamp),
    unread_count = least(unread_count + 1, 1000000),
    status = case
      when status in ('converted', 'spam', 'closed') then status
      when v_consent = 'confirmed' then 'ready_for_review'
      else 'awaiting_details'
    end,
    consent_status = v_consent,
    consent_recorded_at = case
      when v_consent = 'confirmed' then coalesce(consent_recorded_at, p_provider_timestamp)
      else consent_recorded_at
    end
  where id = v_conversation_id;

  v_should_auto_ack := v_new_conversation;

  update private.meta_messenger_events
  set processing_status = 'processed', processed_at = clock_timestamp()
  where id = v_event_id;

  insert into public.audit_events (
    firm_id, actor_user_id, event_type, entity_table, entity_id, metadata
  ) values (
    v_firm_id,
    null,
    'meta_messenger.inbound_received',
    'meta_messenger_conversations',
    v_conversation_id,
    jsonb_build_object(
      'request_id', p_request_id,
      'event_type', p_event_type,
      'message_type', p_message_type
    )
  );

  return jsonb_build_object(
    'status', 'accepted',
    'conversation_id', v_conversation_id,
    'message_id', v_message_id,
    'new_conversation', v_new_conversation,
    'should_auto_ack', v_should_auto_ack
  );
exception
  when others then
    if v_event_id is not null then
      update private.meta_messenger_events
      set processing_status = 'failed',
          processed_at = clock_timestamp(),
          error_reference = sqlstate
      where id = v_event_id;
    end if;
    raise;
end;
$$;

revoke all on function public.ingest_meta_messenger_message(
  text, text, text, text, text, text, text,
  public.meta_messenger_message_type, text, timestamptz, text, uuid, text
) from public, anon, authenticated;
grant execute on function public.ingest_meta_messenger_message(
  text, text, text, text, text, text, text,
  public.meta_messenger_message_type, text, timestamptz, text, uuid, text
) to service_role;

create or replace function public.record_meta_messenger_auto_ack(
  p_conversation_id uuid,
  p_provider_message_id text,
  p_body text,
  p_request_id uuid,
  p_idempotency_key text
)
returns uuid
language plpgsql
security definer
set search_path = pg_catalog, public
as $$
declare
  v_firm_id uuid;
  v_message_id uuid;
begin
  if p_conversation_id is null
     or char_length(coalesce(trim(p_provider_message_id), '')) not between 2 and 300
     or char_length(coalesce(p_body, '')) not between 2 and 5000
     or p_request_id is null
     or char_length(coalesce(p_idempotency_key, '')) not between 8 and 300 then
    raise exception 'Invalid Messenger acknowledgement'
      using errcode = 'invalid_parameter_value';
  end if;

  select firm_id into v_firm_id
  from public.meta_messenger_conversations
  where id = p_conversation_id
  for update;

  if v_firm_id is null then
    raise exception 'Messenger conversation not found'
      using errcode = 'no_data_found';
  end if;

  perform set_config('app.meta_messenger_write', 'allowed', true);

  insert into public.meta_messenger_messages (
    firm_id, conversation_id, provider_message_id, direction,
    message_type, status, body, provider_timestamp, request_id,
    idempotency_key
  ) values (
    v_firm_id, p_conversation_id, trim(p_provider_message_id), 'outbound',
    'system', 'sent', p_body, clock_timestamp(), p_request_id,
    p_idempotency_key
  )
  on conflict (firm_id, idempotency_key) do update
    set idempotency_key = excluded.idempotency_key
  returning id into v_message_id;

  update public.meta_messenger_conversations
  set
    auto_ack_sent_at = coalesce(auto_ack_sent_at, clock_timestamp()),
    consent_status = case
      when consent_status = 'not_requested' then 'requested'
      else consent_status
    end,
    status = case
      when status = 'new' then 'awaiting_details'
      else status
    end
  where id = p_conversation_id;

  insert into public.audit_events (
    firm_id, actor_user_id, event_type, entity_table, entity_id, metadata
  ) values (
    v_firm_id,
    null,
    'meta_messenger.auto_ack_sent',
    'meta_messenger_conversations',
    p_conversation_id,
    jsonb_build_object('request_id', p_request_id)
  );

  return v_message_id;
end;
$$;

revoke all on function public.record_meta_messenger_auto_ack(uuid, text, text, uuid, text)
  from public, anon, authenticated;
grant execute on function public.record_meta_messenger_auto_ack(uuid, text, text, uuid, text)
  to service_role;

create or replace function public.convert_meta_messenger_conversation_to_inquiry(
  p_conversation_id uuid,
  p_full_name text,
  p_email text,
  p_phone text,
  p_preferred_contact text,
  p_subject text,
  p_message text,
  p_request_id uuid,
  p_idempotency_key uuid
)
returns jsonb
language plpgsql
security definer
set search_path = pg_catalog, public
as $$
declare
  v_actor_id uuid := auth.uid();
  v_firm_id uuid;
  v_consent_status public.meta_messenger_consent_status;
  v_existing_inquiry_id uuid;
  v_existing_reference text;
  v_inquiry_id uuid;
  v_public_reference text;
begin
  if v_actor_id is null
     or coalesce(((auth.jwt() ->> 'is_anonymous')::boolean), false) then
    raise exception 'Permanent office authentication is required'
      using errcode = 'insufficient_privilege';
  end if;

  select firm_id, consent_status, formal_inquiry_id
  into v_firm_id, v_consent_status, v_existing_inquiry_id
  from public.meta_messenger_conversations
  where id = p_conversation_id
  for update;

  if v_firm_id is null or not public.can_manage_meta_messenger(v_firm_id) then
    raise exception 'Authorized office access is required'
      using errcode = 'insufficient_privilege';
  end if;

  if v_existing_inquiry_id is not null then
    select public_reference into v_existing_reference
    from public.inquiries where id = v_existing_inquiry_id;
    return jsonb_build_object(
      'status', 'accepted',
      'inquiry_id', v_existing_inquiry_id,
      'public_reference', v_existing_reference,
      'replayed', true
    );
  end if;

  if v_consent_status <> 'confirmed' then
    raise exception 'The sender has not yet confirmed consent in Messenger'
      using errcode = 'check_violation';
  end if;

  if p_request_id is null
     or p_idempotency_key is null
     or char_length(trim(coalesce(p_full_name, ''))) not between 2 and 150
     or char_length(trim(coalesce(p_email, ''))) not between 3 and 254
     or position('@' in trim(p_email)) = 0
     or char_length(trim(coalesce(p_subject, ''))) not between 3 and 200
     or char_length(trim(coalesce(p_message, ''))) not between 20 and 5000
     or p_preferred_contact not in ('email', 'phone')
     or char_length(coalesce(trim(p_phone), '')) > 40
     or (p_preferred_contact = 'phone' and nullif(trim(p_phone), '') is null) then
    raise exception 'Please complete the required inquiry details'
      using errcode = 'check_violation';
  end if;

  select id, public_reference
  into v_existing_inquiry_id, v_existing_reference
  from public.inquiries
  where firm_id = v_firm_id and idempotency_key = p_idempotency_key;

  if v_existing_inquiry_id is not null then
    perform set_config('app.meta_messenger_write', 'allowed', true);
    update public.meta_messenger_conversations
    set status = 'converted', formal_inquiry_id = v_existing_inquiry_id
    where id = p_conversation_id;

    return jsonb_build_object(
      'status', 'accepted',
      'inquiry_id', v_existing_inquiry_id,
      'public_reference', v_existing_reference,
      'replayed', true
    );
  end if;

  v_public_reference := 'INQ-' || upper(encode(extensions.gen_random_bytes(8), 'hex'));

  insert into public.inquiries (
    firm_id, public_reference, full_name, email, phone, preferred_contact,
    subject, message, consent_at, consent_version, idempotency_key,
    submission_request_id
  ) values (
    v_firm_id, v_public_reference, trim(p_full_name), lower(trim(p_email)),
    nullif(trim(p_phone), ''), p_preferred_contact, trim(p_subject),
    trim(p_message), clock_timestamp(), 'messenger-consent-v1',
    p_idempotency_key, p_request_id
  ) returning id into v_inquiry_id;

  perform set_config('app.meta_messenger_write', 'allowed', true);
  update public.meta_messenger_conversations
  set status = 'converted', formal_inquiry_id = v_inquiry_id
  where id = p_conversation_id;

  insert into public.audit_events (
    firm_id, actor_user_id, event_type, entity_table, entity_id, metadata
  ) values (
    v_firm_id,
    v_actor_id,
    'meta_messenger.converted_to_inquiry',
    'meta_messenger_conversations',
    p_conversation_id,
    jsonb_build_object(
      'request_id', p_request_id,
      'inquiry_id', v_inquiry_id,
      'public_reference', v_public_reference
    )
  );

  return jsonb_build_object(
    'status', 'accepted',
    'inquiry_id', v_inquiry_id,
    'public_reference', v_public_reference,
    'replayed', false
  );
end;
$$;

revoke all on function public.convert_meta_messenger_conversation_to_inquiry(
  uuid, text, text, text, text, text, text, uuid, uuid
) from public, anon, service_role;
grant execute on function public.convert_meta_messenger_conversation_to_inquiry(
  uuid, text, text, text, text, text, text, uuid, uuid
) to authenticated;

comment on table public.meta_messenger_conversations is
  'Firm-scoped provisional Messenger intake. Conversion requires explicit Messenger consent.';
comment on table private.meta_messenger_identities is
  'Private Page-scoped sender identifiers used only by the server-side Meta integration.';
comment on function public.ingest_meta_messenger_message(
  text, text, text, text, text, text, text,
  public.meta_messenger_message_type, text, timestamptz, text, uuid, text
) is 'Service-role-only, signature-verified Messenger ingestion boundary.';
