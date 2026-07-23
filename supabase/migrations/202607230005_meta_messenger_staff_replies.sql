-- Controlled staff replies for Facebook Messenger.
--
-- Secretaries/paralegals may draft and submit; lawyers approve or return;
-- approved replies may be sent by authorized office staff through the trusted
-- server integration path. Raw Page-scoped sender identifiers remain private.

create type public.meta_messenger_reply_status as enum (
  'draft',
  'pending_approval',
  'returned',
  'approved',
  'sending',
  'sent',
  'failed',
  'cancelled'
);

create table public.meta_messenger_reply_drafts (
  id uuid primary key default gen_random_uuid(),
  firm_id uuid not null references public.firms(id) on delete cascade,
  conversation_id uuid not null,
  body text not null check (char_length(trim(body)) between 2 and 2000),
  status public.meta_messenger_reply_status not null default 'draft',
  review_note text check (review_note is null or char_length(trim(review_note)) between 2 and 2000),
  created_by uuid not null references auth.users(id) on delete restrict,
  updated_by uuid not null references auth.users(id) on delete restrict,
  submitted_by uuid references auth.users(id) on delete set null,
  submitted_at timestamptz,
  approved_by uuid references auth.users(id) on delete set null,
  approved_at timestamptz,
  send_claimed_by uuid references auth.users(id) on delete set null,
  send_claimed_at timestamptz,
  send_request_id uuid,
  sent_message_id uuid references public.meta_messenger_messages(id) on delete set null,
  sent_at timestamptz,
  failure_code text check (failure_code is null or char_length(failure_code) <= 120),
  request_id uuid not null,
  idempotency_key text not null check (char_length(idempotency_key) between 8 and 200),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  row_version bigint not null default 1 check (row_version > 0),
  unique (id, firm_id),
  unique (firm_id, created_by, idempotency_key),
  foreign key (conversation_id, firm_id)
    references public.meta_messenger_conversations(id, firm_id) on delete cascade,
  check (status <> 'pending_approval' or (submitted_by is not null and submitted_at is not null)),
  check (status <> 'returned' or review_note is not null),
  check (status not in ('approved', 'sending', 'sent') or (approved_by is not null and approved_at is not null)),
  check (status <> 'sending' or (send_request_id is not null and send_claimed_by is not null and send_claimed_at is not null)),
  check (status <> 'sent' or (sent_message_id is not null and sent_at is not null))
);

create index meta_messenger_reply_conversation_fk_idx
  on public.meta_messenger_reply_drafts (conversation_id, firm_id);
create index meta_messenger_reply_created_by_fk_idx
  on public.meta_messenger_reply_drafts (created_by);
create index meta_messenger_reply_updated_by_fk_idx
  on public.meta_messenger_reply_drafts (updated_by);
create index meta_messenger_reply_submitted_by_fk_idx
  on public.meta_messenger_reply_drafts (submitted_by);
create index meta_messenger_reply_approved_by_fk_idx
  on public.meta_messenger_reply_drafts (approved_by);
create index meta_messenger_reply_send_claimed_by_fk_idx
  on public.meta_messenger_reply_drafts (send_claimed_by);
create index meta_messenger_reply_sent_message_fk_idx
  on public.meta_messenger_reply_drafts (sent_message_id);
create index meta_messenger_reply_queue_idx
  on public.meta_messenger_reply_drafts (firm_id, status, updated_at desc);

alter table public.meta_messenger_reply_drafts enable row level security;
revoke all on public.meta_messenger_reply_drafts from public, anon, authenticated;
grant select on public.meta_messenger_reply_drafts to authenticated, service_role;

create policy meta_messenger_reply_select_member
  on public.meta_messenger_reply_drafts
  for select
  to authenticated
  using (public.is_firm_member(firm_id));

create policy require_permanent_user
  on public.meta_messenger_reply_drafts
  as restrictive
  for all
  to authenticated
  using (coalesce((((select auth.jwt()) ->> 'is_anonymous')::boolean), false) = false)
  with check (coalesce((((select auth.jwt()) ->> 'is_anonymous')::boolean), false) = false);

create trigger meta_messenger_reply_set_updated_at_and_version
  before update on public.meta_messenger_reply_drafts
  for each row execute function public.set_updated_at_and_version();

create trigger meta_messenger_reply_guard
  before insert or update or delete on public.meta_messenger_reply_drafts
  for each row execute function public.guard_meta_messenger_write();

create or replace function public.can_approve_meta_messenger_reply(p_firm_id uuid)
returns boolean
language sql
stable
security definer
set search_path = pg_catalog, public
as $$
  select public.has_firm_role(
    p_firm_id,
    array['firm_admin','managing_partner','partner','associate']::public.membership_role[]
  );
$$;

revoke all on function public.can_approve_meta_messenger_reply(uuid)
  from public, anon, authenticated, service_role;

create or replace function public.create_meta_messenger_reply_draft(
  p_conversation_id uuid,
  p_body text,
  p_request_id uuid,
  p_idempotency_key text
)
returns jsonb
language plpgsql
security definer
set search_path = pg_catalog, public
as $$
declare
  v_actor uuid := auth.uid();
  v_firm_id uuid;
  v_reply_id uuid;
  v_version bigint;
  v_existing public.meta_messenger_reply_drafts%rowtype;
begin
  if v_actor is null or coalesce(((auth.jwt() ->> 'is_anonymous')::boolean), false) then
    raise exception 'Permanent office authentication is required' using errcode = 'insufficient_privilege';
  end if;

  select firm_id into v_firm_id
  from public.meta_messenger_conversations
  where id = p_conversation_id and status not in ('spam', 'closed');

  if v_firm_id is null or not public.can_manage_meta_messenger(v_firm_id) then
    raise exception 'Authorized office access is required' using errcode = 'insufficient_privilege';
  end if;

  if p_request_id is null
     or char_length(coalesce(trim(p_body), '')) not between 2 and 2000
     or char_length(coalesce(p_idempotency_key, '')) not between 8 and 200 then
    raise exception 'Please review the reply before saving' using errcode = 'check_violation';
  end if;

  select * into v_existing
  from public.meta_messenger_reply_drafts
  where firm_id = v_firm_id and created_by = v_actor and idempotency_key = p_idempotency_key;

  if v_existing.id is not null then
    return jsonb_build_object(
      'status', v_existing.status,
      'reply_id', v_existing.id,
      'row_version', v_existing.row_version,
      'replayed', true
    );
  end if;

  perform set_config('app.meta_messenger_write', 'allowed', true);

  insert into public.meta_messenger_reply_drafts (
    firm_id, conversation_id, body, created_by, updated_by,
    request_id, idempotency_key
  ) values (
    v_firm_id, p_conversation_id, trim(p_body), v_actor, v_actor,
    p_request_id, p_idempotency_key
  ) returning id, row_version into v_reply_id, v_version;

  insert into public.audit_events (
    firm_id, actor_user_id, event_type, entity_table, entity_id, metadata
  ) values (
    v_firm_id, v_actor, 'meta_messenger.reply_draft_created',
    'meta_messenger_reply_drafts', v_reply_id,
    jsonb_build_object('request_id', p_request_id, 'conversation_id', p_conversation_id)
  );

  return jsonb_build_object(
    'status', 'draft', 'reply_id', v_reply_id, 'row_version', v_version, 'replayed', false
  );
end;
$$;

revoke all on function public.create_meta_messenger_reply_draft(uuid, text, uuid, text)
  from public, anon, authenticated, service_role;
grant execute on function public.create_meta_messenger_reply_draft(uuid, text, uuid, text)
  to authenticated;

create or replace function public.update_meta_messenger_reply_draft(
  p_reply_id uuid,
  p_body text,
  p_expected_row_version bigint,
  p_request_id uuid
)
returns jsonb
language plpgsql
security definer
set search_path = pg_catalog, public
as $$
declare
  v_actor uuid := auth.uid();
  v_reply public.meta_messenger_reply_drafts%rowtype;
  v_version bigint;
begin
  select * into v_reply from public.meta_messenger_reply_drafts where id = p_reply_id for update;

  if v_actor is null or v_reply.id is null or v_reply.created_by <> v_actor
     or not public.can_manage_meta_messenger(v_reply.firm_id) then
    raise exception 'Only the draft author can change this reply' using errcode = 'insufficient_privilege';
  end if;

  if v_reply.row_version <> p_expected_row_version then
    raise exception 'This reply was changed by someone else' using errcode = 'serialization_failure';
  end if;

  if v_reply.status not in ('draft', 'returned', 'failed') then
    raise exception 'This reply cannot be edited in its present state' using errcode = 'check_violation';
  end if;

  if p_request_id is null or char_length(coalesce(trim(p_body), '')) not between 2 and 2000 then
    raise exception 'Please review the reply before saving' using errcode = 'check_violation';
  end if;

  perform set_config('app.meta_messenger_write', 'allowed', true);
  update public.meta_messenger_reply_drafts
  set body = trim(p_body), status = 'draft', review_note = null,
      failure_code = null, updated_by = v_actor, request_id = p_request_id
  where id = p_reply_id
  returning row_version into v_version;

  insert into public.audit_events (
    firm_id, actor_user_id, event_type, entity_table, entity_id, metadata
  ) values (
    v_reply.firm_id, v_actor, 'meta_messenger.reply_draft_updated',
    'meta_messenger_reply_drafts', p_reply_id,
    jsonb_build_object('request_id', p_request_id)
  );

  return jsonb_build_object('status', 'draft', 'reply_id', p_reply_id, 'row_version', v_version);
end;
$$;

revoke all on function public.update_meta_messenger_reply_draft(uuid, text, bigint, uuid)
  from public, anon, authenticated, service_role;
grant execute on function public.update_meta_messenger_reply_draft(uuid, text, bigint, uuid)
  to authenticated;

create or replace function public.submit_meta_messenger_reply_for_approval(
  p_reply_id uuid,
  p_expected_row_version bigint,
  p_request_id uuid
)
returns jsonb
language plpgsql
security definer
set search_path = pg_catalog, public
as $$
declare
  v_actor uuid := auth.uid();
  v_reply public.meta_messenger_reply_drafts%rowtype;
  v_version bigint;
begin
  select * into v_reply from public.meta_messenger_reply_drafts where id = p_reply_id for update;

  if v_actor is null or v_reply.id is null or v_reply.created_by <> v_actor
     or not public.can_manage_meta_messenger(v_reply.firm_id) then
    raise exception 'Only the draft author can submit this reply' using errcode = 'insufficient_privilege';
  end if;

  if v_reply.row_version <> p_expected_row_version then
    raise exception 'This reply was changed by someone else' using errcode = 'serialization_failure';
  end if;

  if v_reply.status not in ('draft', 'returned', 'failed') then
    raise exception 'This reply cannot be submitted in its present state' using errcode = 'check_violation';
  end if;

  perform set_config('app.meta_messenger_write', 'allowed', true);
  update public.meta_messenger_reply_drafts
  set status = 'pending_approval', submitted_by = v_actor, submitted_at = clock_timestamp(),
      review_note = null, failure_code = null, updated_by = v_actor, request_id = p_request_id
  where id = p_reply_id
  returning row_version into v_version;

  insert into public.audit_events (
    firm_id, actor_user_id, event_type, entity_table, entity_id, metadata
  ) values (
    v_reply.firm_id, v_actor, 'meta_messenger.reply_submitted',
    'meta_messenger_reply_drafts', p_reply_id,
    jsonb_build_object('request_id', p_request_id)
  );

  return jsonb_build_object('status', 'pending_approval', 'reply_id', p_reply_id, 'row_version', v_version);
end;
$$;

revoke all on function public.submit_meta_messenger_reply_for_approval(uuid, bigint, uuid)
  from public, anon, authenticated, service_role;
grant execute on function public.submit_meta_messenger_reply_for_approval(uuid, bigint, uuid)
  to authenticated;

create or replace function public.approve_meta_messenger_reply(
  p_reply_id uuid,
  p_expected_row_version bigint,
  p_request_id uuid
)
returns jsonb
language plpgsql
security definer
set search_path = pg_catalog, public
as $$
declare
  v_actor uuid := auth.uid();
  v_reply public.meta_messenger_reply_drafts%rowtype;
  v_author_is_lawyer boolean;
  v_version bigint;
begin
  select * into v_reply from public.meta_messenger_reply_drafts where id = p_reply_id for update;

  if v_actor is null or v_reply.id is null or not public.can_approve_meta_messenger_reply(v_reply.firm_id) then
    raise exception 'A lawyer must approve this Messenger reply' using errcode = 'insufficient_privilege';
  end if;

  if v_reply.row_version <> p_expected_row_version then
    raise exception 'This reply was changed by someone else' using errcode = 'serialization_failure';
  end if;

  if v_reply.status <> 'pending_approval' then
    raise exception 'This reply is not waiting for approval' using errcode = 'check_violation';
  end if;

  select exists (
    select 1 from public.firm_memberships fm
    where fm.firm_id = v_reply.firm_id and fm.user_id = v_reply.created_by
      and fm.status = 'active'
      and fm.role = any(array['firm_admin','managing_partner','partner','associate']::public.membership_role[])
  ) into v_author_is_lawyer;

  if not v_author_is_lawyer and v_reply.created_by = v_actor then
    raise exception 'A non-lawyer draft requires a separate lawyer approval' using errcode = 'insufficient_privilege';
  end if;

  perform set_config('app.meta_messenger_write', 'allowed', true);
  update public.meta_messenger_reply_drafts
  set status = 'approved', approved_by = v_actor, approved_at = clock_timestamp(),
      review_note = null, updated_by = v_actor, request_id = p_request_id
  where id = p_reply_id
  returning row_version into v_version;

  insert into public.audit_events (
    firm_id, actor_user_id, event_type, entity_table, entity_id, metadata
  ) values (
    v_reply.firm_id, v_actor, 'meta_messenger.reply_approved',
    'meta_messenger_reply_drafts', p_reply_id,
    jsonb_build_object('request_id', p_request_id, 'author_id', v_reply.created_by)
  );

  return jsonb_build_object('status', 'approved', 'reply_id', p_reply_id, 'row_version', v_version);
end;
$$;

revoke all on function public.approve_meta_messenger_reply(uuid, bigint, uuid)
  from public, anon, authenticated, service_role;
grant execute on function public.approve_meta_messenger_reply(uuid, bigint, uuid)
  to authenticated;

create or replace function public.return_meta_messenger_reply(
  p_reply_id uuid,
  p_note text,
  p_expected_row_version bigint,
  p_request_id uuid
)
returns jsonb
language plpgsql
security definer
set search_path = pg_catalog, public
as $$
declare
  v_actor uuid := auth.uid();
  v_reply public.meta_messenger_reply_drafts%rowtype;
  v_version bigint;
begin
  select * into v_reply from public.meta_messenger_reply_drafts where id = p_reply_id for update;

  if v_actor is null or v_reply.id is null or not public.can_approve_meta_messenger_reply(v_reply.firm_id) then
    raise exception 'A lawyer must review this Messenger reply' using errcode = 'insufficient_privilege';
  end if;

  if v_reply.row_version <> p_expected_row_version then
    raise exception 'This reply was changed by someone else' using errcode = 'serialization_failure';
  end if;

  if v_reply.status <> 'pending_approval'
     or char_length(coalesce(trim(p_note), '')) not between 2 and 2000 then
    raise exception 'Please explain what must be changed' using errcode = 'check_violation';
  end if;

  perform set_config('app.meta_messenger_write', 'allowed', true);
  update public.meta_messenger_reply_drafts
  set status = 'returned', review_note = trim(p_note), approved_by = null, approved_at = null,
      updated_by = v_actor, request_id = p_request_id
  where id = p_reply_id
  returning row_version into v_version;

  insert into public.audit_events (
    firm_id, actor_user_id, event_type, entity_table, entity_id, metadata
  ) values (
    v_reply.firm_id, v_actor, 'meta_messenger.reply_returned',
    'meta_messenger_reply_drafts', p_reply_id,
    jsonb_build_object('request_id', p_request_id)
  );

  return jsonb_build_object('status', 'returned', 'reply_id', p_reply_id, 'row_version', v_version);
end;
$$;

revoke all on function public.return_meta_messenger_reply(uuid, text, bigint, uuid)
  from public, anon, authenticated, service_role;
grant execute on function public.return_meta_messenger_reply(uuid, text, bigint, uuid)
  to authenticated;

create or replace function public.cancel_meta_messenger_reply(
  p_reply_id uuid,
  p_expected_row_version bigint,
  p_request_id uuid
)
returns jsonb
language plpgsql
security definer
set search_path = pg_catalog, public
as $$
declare
  v_actor uuid := auth.uid();
  v_reply public.meta_messenger_reply_drafts%rowtype;
  v_version bigint;
begin
  select * into v_reply from public.meta_messenger_reply_drafts where id = p_reply_id for update;

  if v_actor is null or v_reply.id is null
     or (v_reply.created_by <> v_actor and not public.can_approve_meta_messenger_reply(v_reply.firm_id)) then
    raise exception 'You are not authorized to cancel this reply' using errcode = 'insufficient_privilege';
  end if;

  if v_reply.row_version <> p_expected_row_version then
    raise exception 'This reply was changed by someone else' using errcode = 'serialization_failure';
  end if;

  if v_reply.status in ('sending', 'sent', 'cancelled') then
    raise exception 'This reply can no longer be cancelled' using errcode = 'check_violation';
  end if;

  perform set_config('app.meta_messenger_write', 'allowed', true);
  update public.meta_messenger_reply_drafts
  set status = 'cancelled', updated_by = v_actor, request_id = p_request_id
  where id = p_reply_id
  returning row_version into v_version;

  insert into public.audit_events (
    firm_id, actor_user_id, event_type, entity_table, entity_id, metadata
  ) values (
    v_reply.firm_id, v_actor, 'meta_messenger.reply_cancelled',
    'meta_messenger_reply_drafts', p_reply_id,
    jsonb_build_object('request_id', p_request_id)
  );

  return jsonb_build_object('status', 'cancelled', 'reply_id', p_reply_id, 'row_version', v_version);
end;
$$;

revoke all on function public.cancel_meta_messenger_reply(uuid, bigint, uuid)
  from public, anon, authenticated, service_role;
grant execute on function public.cancel_meta_messenger_reply(uuid, bigint, uuid)
  to authenticated;

create or replace function public.claim_meta_messenger_reply_for_send(
  p_reply_id uuid,
  p_expected_row_version bigint,
  p_request_id uuid
)
returns jsonb
language plpgsql
security definer
set search_path = pg_catalog, public
as $$
declare
  v_actor uuid := auth.uid();
  v_reply public.meta_messenger_reply_drafts%rowtype;
  v_version bigint;
begin
  select * into v_reply from public.meta_messenger_reply_drafts where id = p_reply_id for update;

  if v_actor is null or v_reply.id is null or not public.can_manage_meta_messenger(v_reply.firm_id) then
    raise exception 'Authorized office access is required' using errcode = 'insufficient_privilege';
  end if;

  if v_reply.row_version <> p_expected_row_version then
    raise exception 'This reply was changed by someone else' using errcode = 'serialization_failure';
  end if;

  if v_reply.status <> 'approved' then
    raise exception 'This reply must be approved before it can be sent' using errcode = 'check_violation';
  end if;

  perform set_config('app.meta_messenger_write', 'allowed', true);
  update public.meta_messenger_reply_drafts
  set status = 'sending', send_request_id = p_request_id,
      send_claimed_by = v_actor, send_claimed_at = clock_timestamp(),
      updated_by = v_actor, request_id = p_request_id
  where id = p_reply_id
  returning row_version into v_version;

  insert into public.audit_events (
    firm_id, actor_user_id, event_type, entity_table, entity_id, metadata
  ) values (
    v_reply.firm_id, v_actor, 'meta_messenger.reply_send_claimed',
    'meta_messenger_reply_drafts', p_reply_id,
    jsonb_build_object('request_id', p_request_id)
  );

  return jsonb_build_object(
    'status', 'sending', 'reply_id', p_reply_id,
    'conversation_id', v_reply.conversation_id,
    'row_version', v_version
  );
end;
$$;

revoke all on function public.claim_meta_messenger_reply_for_send(uuid, bigint, uuid)
  from public, anon, authenticated, service_role;
grant execute on function public.claim_meta_messenger_reply_for_send(uuid, bigint, uuid)
  to authenticated;

create or replace function public.get_meta_messenger_reply_delivery_target(
  p_reply_id uuid,
  p_request_id uuid
)
returns jsonb
language plpgsql
security definer
set search_path = pg_catalog, public, private
as $$
declare
  v_reply public.meta_messenger_reply_drafts%rowtype;
  v_page_id text;
  v_sender_psid text;
begin
  if auth.role() <> 'service_role' then
    raise exception 'Trusted integration access is required' using errcode = 'insufficient_privilege';
  end if;

  select * into v_reply
  from public.meta_messenger_reply_drafts
  where id = p_reply_id and status = 'sending' and send_request_id = p_request_id;

  if v_reply.id is null then
    raise exception 'Messenger reply is not ready for delivery' using errcode = 'no_data_found';
  end if;

  select page_id, sender_psid into v_page_id, v_sender_psid
  from private.meta_messenger_identities
  where conversation_id = v_reply.conversation_id and firm_id = v_reply.firm_id;

  if v_sender_psid is null then
    raise exception 'Messenger delivery identity was not found' using errcode = 'no_data_found';
  end if;

  return jsonb_build_object(
    'reply_id', v_reply.id,
    'conversation_id', v_reply.conversation_id,
    'firm_id', v_reply.firm_id,
    'page_id', v_page_id,
    'sender_psid', v_sender_psid,
    'body', v_reply.body
  );
end;
$$;

revoke all on function public.get_meta_messenger_reply_delivery_target(uuid, uuid)
  from public, anon, authenticated, service_role;
grant execute on function public.get_meta_messenger_reply_delivery_target(uuid, uuid)
  to service_role;

create or replace function public.complete_meta_messenger_reply_send(
  p_reply_id uuid,
  p_request_id uuid,
  p_provider_message_id text
)
returns uuid
language plpgsql
security definer
set search_path = pg_catalog, public
as $$
declare
  v_reply public.meta_messenger_reply_drafts%rowtype;
  v_message_id uuid;
begin
  if auth.role() <> 'service_role' then
    raise exception 'Trusted integration access is required' using errcode = 'insufficient_privilege';
  end if;

  select * into v_reply from public.meta_messenger_reply_drafts where id = p_reply_id for update;

  if v_reply.status = 'sent' and v_reply.send_request_id = p_request_id then
    return v_reply.sent_message_id;
  end if;

  if v_reply.id is null or v_reply.status <> 'sending' or v_reply.send_request_id <> p_request_id
     or char_length(coalesce(trim(p_provider_message_id), '')) not between 2 and 300 then
    raise exception 'Messenger reply could not be completed' using errcode = 'check_violation';
  end if;

  perform set_config('app.meta_messenger_write', 'allowed', true);

  insert into public.meta_messenger_messages (
    firm_id, conversation_id, provider_message_id, direction,
    message_type, status, body, provider_timestamp, request_id,
    idempotency_key, created_by, approved_by
  ) values (
    v_reply.firm_id, v_reply.conversation_id, trim(p_provider_message_id), 'outbound',
    'text', 'sent', v_reply.body, clock_timestamp(), p_request_id,
    'meta-reply:' || v_reply.id::text, v_reply.created_by, v_reply.approved_by
  )
  on conflict (firm_id, idempotency_key) do update
    set idempotency_key = excluded.idempotency_key
  returning id into v_message_id;

  update public.meta_messenger_reply_drafts
  set status = 'sent', sent_message_id = v_message_id, sent_at = clock_timestamp(),
      failure_code = null, request_id = p_request_id
  where id = p_reply_id;

  update public.meta_messenger_conversations
  set last_message_at = greatest(last_message_at, clock_timestamp())
  where id = v_reply.conversation_id;

  insert into public.audit_events (
    firm_id, actor_user_id, event_type, entity_table, entity_id, metadata
  ) values (
    v_reply.firm_id, v_reply.send_claimed_by, 'meta_messenger.reply_sent',
    'meta_messenger_reply_drafts', p_reply_id,
    jsonb_build_object('request_id', p_request_id, 'message_id', v_message_id)
  );

  return v_message_id;
end;
$$;

revoke all on function public.complete_meta_messenger_reply_send(uuid, uuid, text)
  from public, anon, authenticated, service_role;
grant execute on function public.complete_meta_messenger_reply_send(uuid, uuid, text)
  to service_role;

create or replace function public.fail_meta_messenger_reply_send(
  p_reply_id uuid,
  p_request_id uuid,
  p_failure_code text
)
returns void
language plpgsql
security definer
set search_path = pg_catalog, public
as $$
declare
  v_reply public.meta_messenger_reply_drafts%rowtype;
begin
  if auth.role() <> 'service_role' then
    raise exception 'Trusted integration access is required' using errcode = 'insufficient_privilege';
  end if;

  select * into v_reply from public.meta_messenger_reply_drafts where id = p_reply_id for update;

  if v_reply.id is null or v_reply.status <> 'sending' or v_reply.send_request_id <> p_request_id then
    return;
  end if;

  perform set_config('app.meta_messenger_write', 'allowed', true);
  update public.meta_messenger_reply_drafts
  set status = 'failed', failure_code = left(coalesce(p_failure_code, 'send_failed'), 120),
      request_id = p_request_id
  where id = p_reply_id;

  insert into public.audit_events (
    firm_id, actor_user_id, event_type, entity_table, entity_id, metadata
  ) values (
    v_reply.firm_id, v_reply.send_claimed_by, 'meta_messenger.reply_send_failed',
    'meta_messenger_reply_drafts', p_reply_id,
    jsonb_build_object('request_id', p_request_id, 'failure_code', left(coalesce(p_failure_code, 'send_failed'), 120))
  );
end;
$$;

revoke all on function public.fail_meta_messenger_reply_send(uuid, uuid, text)
  from public, anon, authenticated, service_role;
grant execute on function public.fail_meta_messenger_reply_send(uuid, uuid, text)
  to service_role;
