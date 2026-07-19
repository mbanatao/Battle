-- Phase 1A public inquiry controls.
-- Adds a non-sequential public reference, immutable source payloads, idempotency,
-- request correlation and a database-backed rate-limit bucket.

create schema if not exists private;

revoke all on schema private from public, anon, authenticated;
grant usage on schema private to service_role;

create table private.public_submission_rate_limits (
  firm_id uuid not null references public.firms(id) on delete cascade,
  route text not null check (route in ('public_inquiry')),
  source_key text not null check (source_key ~ '^[0-9a-f]{64}$'),
  window_started_at timestamptz not null,
  request_count integer not null check (request_count between 1 and 1001),
  updated_at timestamptz not null,
  primary key (firm_id, route, source_key)
);

alter table private.public_submission_rate_limits enable row level security;

revoke all on private.public_submission_rate_limits from public, anon, authenticated;
grant select, insert, update on private.public_submission_rate_limits to service_role;

alter table public.inquiries
  add column public_reference text,
  add column consent_version text,
  add column idempotency_key uuid,
  add column submission_request_id uuid;

update public.inquiries
set
  public_reference = 'INQ-' || upper(encode(extensions.gen_random_bytes(8), 'hex')),
  consent_version = 'legacy-unversioned',
  idempotency_key = gen_random_uuid(),
  submission_request_id = gen_random_uuid();

alter table public.inquiries
  alter column public_reference set default (
    'INQ-' || upper(encode(extensions.gen_random_bytes(8), 'hex'))
  ),
  alter column public_reference set not null,
  alter column consent_version set default 'legacy-unversioned',
  alter column consent_version set not null,
  alter column idempotency_key set default gen_random_uuid(),
  alter column idempotency_key set not null,
  alter column submission_request_id set default gen_random_uuid(),
  alter column submission_request_id set not null,
  add constraint inquiries_public_reference_format_check
    check (public_reference ~ '^INQ-[0-9A-F]{16}$'),
  add constraint inquiries_public_reference_key unique (public_reference),
  add constraint inquiries_firm_idempotency_key unique (firm_id, idempotency_key),
  add constraint inquiries_submission_request_id_key unique (submission_request_id);

create or replace function public.protect_inquiry_submission()
returns trigger
language plpgsql
security invoker
set search_path = ''
as $$
begin
  if new.firm_id is distinct from old.firm_id
     or new.full_name is distinct from old.full_name
     or new.email is distinct from old.email
     or new.phone is distinct from old.phone
     or new.preferred_contact is distinct from old.preferred_contact
     or new.subject is distinct from old.subject
     or new.message is distinct from old.message
     or new.consent_at is distinct from old.consent_at
     or new.consent_version is distinct from old.consent_version
     or new.public_reference is distinct from old.public_reference
     or new.idempotency_key is distinct from old.idempotency_key
     or new.submission_request_id is distinct from old.submission_request_id
     or new.created_at is distinct from old.created_at then
    raise exception using
      errcode = '23514',
      message = 'Original public inquiry fields are immutable.';
  end if;

  return new;
end;
$$;

revoke execute on function public.protect_inquiry_submission() from public, anon, authenticated;

create trigger inquiries_protect_original_submission
before update on public.inquiries
for each row execute function public.protect_inquiry_submission();

create or replace function private.consume_public_submission_limit(
  p_firm_id uuid,
  p_route text,
  p_source_key text,
  p_max_attempts integer,
  p_window_seconds integer
)
returns table (allowed boolean, retry_after_seconds integer)
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_now timestamptz := clock_timestamp();
  v_window_started_at timestamptz;
  v_request_count integer;
begin
  if p_route <> 'public_inquiry'
     or p_source_key !~ '^[0-9a-f]{64}$'
     or p_max_attempts not between 1 and 1000
     or p_window_seconds not between 60 and 86400 then
    raise exception using errcode = '22023', message = 'Invalid public submission limit input.';
  end if;

  insert into private.public_submission_rate_limits as limits (
    firm_id,
    route,
    source_key,
    window_started_at,
    request_count,
    updated_at
  ) values (
    p_firm_id,
    p_route,
    p_source_key,
    v_now,
    1,
    v_now
  )
  on conflict (firm_id, route, source_key) do update
  set
    window_started_at = case
      when limits.window_started_at <= v_now - make_interval(secs => p_window_seconds) then v_now
      else limits.window_started_at
    end,
    request_count = case
      when limits.window_started_at <= v_now - make_interval(secs => p_window_seconds) then 1
      else least(limits.request_count + 1, p_max_attempts + 1)
    end,
    updated_at = v_now
  returning limits.window_started_at, limits.request_count
  into v_window_started_at, v_request_count;

  if v_request_count > p_max_attempts then
    return query
      select
        false,
        greatest(
          1,
          ceil(
            extract(
              epoch from (
                v_window_started_at
                + make_interval(secs => p_window_seconds)
                - clock_timestamp()
              )
            )
          )::integer
        );
    return;
  end if;

  return query select true, 0;
end;
$$;

revoke execute on function private.consume_public_submission_limit(uuid, text, text, integer, integer)
  from public, anon, authenticated;
grant execute on function private.consume_public_submission_limit(uuid, text, text, integer, integer)
  to service_role;

revoke execute on function public.submit_public_inquiry(text, text, text, text, text, text, text, boolean)
  from public, anon, authenticated;
drop function public.submit_public_inquiry(text, text, text, text, text, text, text, boolean);

create function public.submit_public_inquiry(
  p_firm_slug text,
  p_full_name text,
  p_email text,
  p_phone text,
  p_preferred_contact text,
  p_subject text,
  p_message text,
  p_consent boolean,
  p_consent_version text,
  p_idempotency_key uuid,
  p_request_id uuid,
  p_rate_limit_key text
)
returns jsonb
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_firm_id uuid;
  v_existing_reference text;
  v_public_reference text;
  v_allowed boolean;
  v_retry_after_seconds integer;
begin
  if p_consent is not true
     or p_full_name is null
     or char_length(trim(p_full_name)) not between 2 and 150
     or p_email is null
     or char_length(trim(p_email)) not between 3 and 254
     or position('@' in trim(p_email)) = 0
     or p_subject is null
     or char_length(trim(p_subject)) not between 3 and 200
     or p_message is null
     or char_length(trim(p_message)) not between 20 and 5000
     or p_preferred_contact not in ('email', 'phone')
     or char_length(coalesce(trim(p_phone), '')) > 40
     or (p_preferred_contact = 'phone' and nullif(trim(p_phone), '') is null)
     or p_consent_version is null
     or p_consent_version !~ '^[a-z0-9][a-z0-9._-]{2,79}$'
     or p_idempotency_key is null
     or p_request_id is null
     or p_rate_limit_key is null
     or p_rate_limit_key !~ '^[0-9a-f]{64}$' then
    raise exception using errcode = '22023', message = 'Invalid inquiry.';
  end if;

  select firms.id
  into v_firm_id
  from public.firms as firms
  where firms.slug = p_firm_slug
    and firms.status = 'active';

  if v_firm_id is null then
    raise exception using errcode = '22023', message = 'Firm not found.';
  end if;

  perform pg_advisory_xact_lock(
    hashtextextended(v_firm_id::text || ':' || p_idempotency_key::text, 0)
  );

  select inquiries.public_reference
  into v_existing_reference
  from public.inquiries as inquiries
  where inquiries.firm_id = v_firm_id
    and inquiries.idempotency_key = p_idempotency_key;

  if v_existing_reference is not null then
    return jsonb_build_object(
      'status', 'accepted',
      'public_reference', v_existing_reference,
      'replayed', true
    );
  end if;

  select limits.allowed, limits.retry_after_seconds
  into v_allowed, v_retry_after_seconds
  from private.consume_public_submission_limit(
    v_firm_id,
    'public_inquiry',
    p_rate_limit_key,
    5,
    900
  ) as limits;

  if not v_allowed then
    return jsonb_build_object(
      'status', 'rate_limited',
      'retry_after_seconds', v_retry_after_seconds
    );
  end if;

  v_public_reference := 'INQ-' || upper(encode(extensions.gen_random_bytes(8), 'hex'));

  insert into public.inquiries (
    firm_id,
    public_reference,
    full_name,
    email,
    phone,
    preferred_contact,
    subject,
    message,
    consent_at,
    consent_version,
    idempotency_key,
    submission_request_id
  ) values (
    v_firm_id,
    v_public_reference,
    trim(p_full_name),
    lower(trim(p_email)),
    nullif(trim(p_phone), ''),
    p_preferred_contact,
    trim(p_subject),
    trim(p_message),
    clock_timestamp(),
    p_consent_version,
    p_idempotency_key,
    p_request_id
  );

  return jsonb_build_object(
    'status', 'accepted',
    'public_reference', v_public_reference,
    'replayed', false
  );
end;
$$;

revoke execute on function public.submit_public_inquiry(
  text, text, text, text, text, text, text, boolean, text, uuid, uuid, text
) from public, anon, authenticated;
grant execute on function public.submit_public_inquiry(
  text, text, text, text, text, text, text, boolean, text, uuid, uuid, text
) to service_role;

grant select on public.firms, public.inquiries to service_role;
grant insert on public.inquiries to service_role;

create or replace function public.log_row_change()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_row jsonb;
  v_firm_id uuid;
  v_entity_id uuid;
  v_metadata jsonb := '{}'::jsonb;
begin
  v_row := case when tg_op = 'DELETE' then to_jsonb(old) else to_jsonb(new) end;
  v_firm_id := nullif(v_row ->> 'firm_id', '')::uuid;
  v_entity_id := nullif(v_row ->> 'id', '')::uuid;

  if tg_table_name = 'inquiries' and v_row ? 'submission_request_id' then
    v_metadata := jsonb_build_object('request_id', v_row ->> 'submission_request_id');
  end if;

  insert into public.audit_events (
    firm_id,
    actor_user_id,
    event_type,
    entity_table,
    entity_id,
    metadata
  ) values (
    v_firm_id,
    auth.uid(),
    lower(tg_op),
    tg_table_name,
    v_entity_id,
    v_metadata
  );

  return case when tg_op = 'DELETE' then old else new end;
end;
$$;

comment on column public.inquiries.public_reference is
  'Random caller-facing inquiry reference. It is not an internal intake or matter number.';
comment on table private.public_submission_rate_limits is
  'Private fixed-window counters keyed by a server-generated HMAC; raw client addresses are not stored.';
