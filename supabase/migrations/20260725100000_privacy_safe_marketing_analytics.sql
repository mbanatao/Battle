-- Privacy-safe public marketing analytics.
-- Supabase remains the system of record. PostHog may read only the isolated,
-- de-identified analytics.marketing_funnel_events table.

create schema if not exists analytics;

do $warehouse_role$
begin
  if not exists (
    select 1 from pg_roles where rolname = 'posthog_warehouse_reader'
  ) then
    execute 'create role posthog_warehouse_reader nologin nosuperuser nocreatedb nocreaterole noinherit noreplication';
  end if;
end;
$warehouse_role$;

revoke all on schema analytics from public, anon, authenticated;
grant usage on schema analytics to service_role;
grant usage on schema analytics to posthog_warehouse_reader;

alter table public.inquiries
  add column outreach_ref text,
  add column utm_source text,
  add column utm_medium text,
  add column utm_campaign text,
  add column utm_content text,
  add column utm_term text,
  add column landing_page text,
  add column analytics_opt_in boolean not null default false,
  add column analytics_consented_at timestamptz;

alter table public.consultation_requests
  add column outreach_ref text,
  add column utm_source text,
  add column utm_medium text,
  add column utm_campaign text,
  add column utm_content text,
  add column utm_term text,
  add column landing_page text,
  add column analytics_opt_in boolean not null default false,
  add column analytics_consented_at timestamptz;

alter table public.inquiries
  add constraint inquiries_outreach_ref_check
    check (outreach_ref is null or outreach_ref ~ '^[A-Za-z0-9_-]{1,64}$'),
  add constraint inquiries_utm_source_check
    check (utm_source is null or utm_source ~ '^[a-z0-9][a-z0-9._~-]{0,99}$'),
  add constraint inquiries_utm_medium_check
    check (utm_medium is null or utm_medium ~ '^[a-z0-9][a-z0-9._~-]{0,99}$'),
  add constraint inquiries_utm_campaign_check
    check (utm_campaign is null or utm_campaign ~ '^[a-z0-9][a-z0-9._~-]{0,99}$'),
  add constraint inquiries_utm_content_check
    check (utm_content is null or utm_content ~ '^[a-z0-9][a-z0-9._~-]{0,99}$'),
  add constraint inquiries_utm_term_check
    check (utm_term is null or utm_term ~ '^[a-z0-9][a-z0-9._~-]{0,99}$'),
  add constraint inquiries_landing_page_check
    check (landing_page is null or (char_length(landing_page) <= 200 and landing_page ~ '^/[A-Za-z0-9/_-]*$')),
  add constraint inquiries_analytics_consent_check
    check (
      (analytics_opt_in and analytics_consented_at is not null)
      or (not analytics_opt_in and analytics_consented_at is null)
    );

alter table public.consultation_requests
  add constraint consultation_requests_outreach_ref_check
    check (outreach_ref is null or outreach_ref ~ '^[A-Za-z0-9_-]{1,64}$'),
  add constraint consultation_requests_utm_source_check
    check (utm_source is null or utm_source ~ '^[a-z0-9][a-z0-9._~-]{0,99}$'),
  add constraint consultation_requests_utm_medium_check
    check (utm_medium is null or utm_medium ~ '^[a-z0-9][a-z0-9._~-]{0,99}$'),
  add constraint consultation_requests_utm_campaign_check
    check (utm_campaign is null or utm_campaign ~ '^[a-z0-9][a-z0-9._~-]{0,99}$'),
  add constraint consultation_requests_utm_content_check
    check (utm_content is null or utm_content ~ '^[a-z0-9][a-z0-9._~-]{0,99}$'),
  add constraint consultation_requests_utm_term_check
    check (utm_term is null or utm_term ~ '^[a-z0-9][a-z0-9._~-]{0,99}$'),
  add constraint consultation_requests_landing_page_check
    check (landing_page is null or (char_length(landing_page) <= 200 and landing_page ~ '^/[A-Za-z0-9/_-]*$')),
  add constraint consultation_requests_analytics_consent_check
    check (
      (analytics_opt_in and analytics_consented_at is not null)
      or (not analytics_opt_in and analytics_consented_at is null)
    );

create table analytics.marketing_funnel_events (
  id bigint generated always as identity primary key,
  event_name text not null check (
    event_name in (
      'inquiry_submitted',
      'inquiry_status_changed',
      'consultation_submitted',
      'consultation_status_changed'
    )
  ),
  funnel_stage text not null check (funnel_stage ~ '^[a-z][a-z0-9_]{1,63}$'),
  source_kind text not null check (source_kind in ('inquiry', 'consultation')),
  source_record_hash text not null check (source_record_hash ~ '^[0-9a-f]{64}$'),
  status text not null check (status ~ '^[a-z][a-z0-9_]{0,39}$'),
  outreach_ref text check (outreach_ref is null or outreach_ref ~ '^[A-Za-z0-9_-]{1,64}$'),
  utm_source text check (utm_source is null or utm_source ~ '^[a-z0-9][a-z0-9._~-]{0,99}$'),
  utm_medium text check (utm_medium is null or utm_medium ~ '^[a-z0-9][a-z0-9._~-]{0,99}$'),
  utm_campaign text check (utm_campaign is null or utm_campaign ~ '^[a-z0-9][a-z0-9._~-]{0,99}$'),
  utm_content text check (utm_content is null or utm_content ~ '^[a-z0-9][a-z0-9._~-]{0,99}$'),
  utm_term text check (utm_term is null or utm_term ~ '^[a-z0-9][a-z0-9._~-]{0,99}$'),
  landing_page text check (
    landing_page is null
    or (char_length(landing_page) <= 200 and landing_page ~ '^/[A-Za-z0-9/_-]*$')
  ),
  occurred_at timestamptz not null,
  mirrored_at timestamptz not null default clock_timestamp(),
  unique (source_record_hash, event_name, status, occurred_at)
);

create index marketing_funnel_events_occurred_at_idx
  on analytics.marketing_funnel_events (occurred_at desc);
create index marketing_funnel_events_campaign_idx
  on analytics.marketing_funnel_events (utm_campaign, occurred_at desc);
create index marketing_funnel_events_ref_idx
  on analytics.marketing_funnel_events (outreach_ref, occurred_at desc)
  where outreach_ref is not null;

alter table analytics.marketing_funnel_events enable row level security;
revoke all on analytics.marketing_funnel_events from public, anon, authenticated;
grant select on analytics.marketing_funnel_events to service_role;
grant select on analytics.marketing_funnel_events to posthog_warehouse_reader;

create policy marketing_funnel_events_posthog_select
  on analytics.marketing_funnel_events
  for select
  to posthog_warehouse_reader
  using (true);

create or replace function analytics.mirror_marketing_funnel_event()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_new jsonb := to_jsonb(new);
  v_old jsonb := case when tg_op = 'UPDATE' then to_jsonb(old) else '{}'::jsonb end;
  v_source_kind text;
  v_event_name text;
  v_status text;
  v_stage text;
  v_occurred_at timestamptz;
  v_record_hash text;
begin
  if coalesce((v_new ->> 'analytics_opt_in')::boolean, false) is not true then
    return new;
  end if;

  v_source_kind := case
    when tg_table_name = 'inquiries' then 'inquiry'
    when tg_table_name = 'consultation_requests' then 'consultation'
    else null
  end;

  if v_source_kind is null then
    return new;
  end if;

  v_status := v_new ->> 'status';

  if tg_op = 'INSERT' then
    v_event_name := v_source_kind || '_submitted';
    v_stage := v_source_kind || '_submitted';
    v_occurred_at := (v_new ->> 'created_at')::timestamptz;
  elsif tg_op = 'UPDATE' and (v_new ->> 'status') is distinct from (v_old ->> 'status') then
    v_event_name := v_source_kind || '_status_changed';
    v_stage := v_source_kind || '_' || v_status;
    v_occurred_at := (v_new ->> 'updated_at')::timestamptz;
  else
    return new;
  end if;

  v_record_hash := encode(
    extensions.digest(v_source_kind || ':' || (v_new ->> 'id'), 'sha256'),
    'hex'
  );

  insert into analytics.marketing_funnel_events (
    event_name,
    funnel_stage,
    source_kind,
    source_record_hash,
    status,
    outreach_ref,
    utm_source,
    utm_medium,
    utm_campaign,
    utm_content,
    utm_term,
    landing_page,
    occurred_at
  ) values (
    v_event_name,
    v_stage,
    v_source_kind,
    v_record_hash,
    v_status,
    v_new ->> 'outreach_ref',
    v_new ->> 'utm_source',
    v_new ->> 'utm_medium',
    v_new ->> 'utm_campaign',
    v_new ->> 'utm_content',
    v_new ->> 'utm_term',
    v_new ->> 'landing_page',
    v_occurred_at
  )
  on conflict (source_record_hash, event_name, status, occurred_at) do nothing;

  return new;
exception
  when others then
    -- Analytics must never block an intake or staff workflow. Do not include
    -- row values in this warning because source rows contain legal information.
    raise warning 'Marketing analytics mirror failed for %.%', tg_table_schema, tg_table_name;
    return new;
end;
$$;

revoke all on function analytics.mirror_marketing_funnel_event()
  from public, anon, authenticated;

create trigger inquiries_mirror_marketing_funnel
  after insert or update of status on public.inquiries
  for each row execute function analytics.mirror_marketing_funnel_event();

create trigger consultation_requests_mirror_marketing_funnel
  after insert or update of status on public.consultation_requests
  for each row execute function analytics.mirror_marketing_funnel_event();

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
     or new.outreach_ref is distinct from old.outreach_ref
     or new.utm_source is distinct from old.utm_source
     or new.utm_medium is distinct from old.utm_medium
     or new.utm_campaign is distinct from old.utm_campaign
     or new.utm_content is distinct from old.utm_content
     or new.utm_term is distinct from old.utm_term
     or new.landing_page is distinct from old.landing_page
     or new.analytics_opt_in is distinct from old.analytics_opt_in
     or new.analytics_consented_at is distinct from old.analytics_consented_at
     or new.created_at is distinct from old.created_at then
    raise exception using
      errcode = '23514',
      message = 'Original public inquiry fields are immutable.';
  end if;

  return new;
end;
$$;

revoke execute on function public.protect_inquiry_submission()
  from public, anon, authenticated;

create or replace function public.protect_consultation_analytics_attribution()
returns trigger
language plpgsql
security invoker
set search_path = ''
as $$
begin
  if new.outreach_ref is distinct from old.outreach_ref
     or new.utm_source is distinct from old.utm_source
     or new.utm_medium is distinct from old.utm_medium
     or new.utm_campaign is distinct from old.utm_campaign
     or new.utm_content is distinct from old.utm_content
     or new.utm_term is distinct from old.utm_term
     or new.landing_page is distinct from old.landing_page
     or new.analytics_opt_in is distinct from old.analytics_opt_in
     or new.analytics_consented_at is distinct from old.analytics_consented_at then
    raise exception using
      errcode = '23514',
      message = 'Original consultation analytics attribution is immutable.';
  end if;

  return new;
end;
$$;

revoke execute on function public.protect_consultation_analytics_attribution()
  from public, anon, authenticated;

create trigger consultation_requests_protect_analytics_attribution
  before update on public.consultation_requests
  for each row execute function public.protect_consultation_analytics_attribution();

revoke execute on function public.submit_public_consultation(
  text, text, text, text, date, text, text, text, boolean
) from public, anon, authenticated;
drop function public.submit_public_consultation(
  text, text, text, text, date, text, text, text, boolean
);

create function public.submit_public_consultation(
  p_firm_slug text,
  p_full_name text,
  p_email text,
  p_phone text,
  p_requested_date date,
  p_requested_time_window text,
  p_consultation_mode text,
  p_notes text,
  p_consent boolean,
  p_outreach_ref text default null,
  p_utm_source text default null,
  p_utm_medium text default null,
  p_utm_campaign text default null,
  p_utm_content text default null,
  p_utm_term text default null,
  p_landing_page text default null,
  p_analytics_opt_in boolean default false
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_firm_id uuid;
  v_id uuid;
  v_analytics_opt_in boolean := coalesce(p_analytics_opt_in, false);
begin
  if p_consent is not true
     or p_requested_date is null
     or p_requested_date < current_date
     or p_consultation_mode not in ('office', 'video', 'phone')
     or p_full_name is null
     or char_length(trim(p_full_name)) not between 2 and 150
     or p_email is null
     or char_length(trim(p_email)) not between 3 and 254
     or position('@' in trim(p_email)) = 0
     or char_length(coalesce(trim(p_phone), '')) > 40
     or char_length(trim(p_requested_time_window)) not between 2 and 80
     or char_length(coalesce(trim(p_notes), '')) > 2000
     or (p_outreach_ref is not null and p_outreach_ref !~ '^[A-Za-z0-9_-]{1,64}$')
     or (p_utm_source is not null and p_utm_source !~ '^[a-z0-9][a-z0-9._~-]{0,99}$')
     or (p_utm_medium is not null and p_utm_medium !~ '^[a-z0-9][a-z0-9._~-]{0,99}$')
     or (p_utm_campaign is not null and p_utm_campaign !~ '^[a-z0-9][a-z0-9._~-]{0,99}$')
     or (p_utm_content is not null and p_utm_content !~ '^[a-z0-9][a-z0-9._~-]{0,99}$')
     or (p_utm_term is not null and p_utm_term !~ '^[a-z0-9][a-z0-9._~-]{0,99}$')
     or (p_landing_page is not null and (
       char_length(p_landing_page) > 200
       or p_landing_page !~ '^/[A-Za-z0-9/_-]*$'
     )) then
    raise exception using errcode = '22023', message = 'Invalid consultation request.';
  end if;

  select firms.id
  into v_firm_id
  from public.firms as firms
  where firms.slug = p_firm_slug
    and firms.status = 'active';

  if v_firm_id is null then
    raise exception using errcode = '22023', message = 'Firm not found.';
  end if;

  insert into public.consultation_requests (
    firm_id,
    full_name,
    email,
    phone,
    requested_date,
    requested_time_window,
    consultation_mode,
    notes,
    consent_at,
    outreach_ref,
    utm_source,
    utm_medium,
    utm_campaign,
    utm_content,
    utm_term,
    landing_page,
    analytics_opt_in,
    analytics_consented_at
  ) values (
    v_firm_id,
    trim(p_full_name),
    lower(trim(p_email)),
    nullif(trim(p_phone), ''),
    p_requested_date,
    trim(p_requested_time_window),
    p_consultation_mode,
    nullif(trim(p_notes), ''),
    clock_timestamp(),
    p_outreach_ref,
    case when v_analytics_opt_in then p_utm_source else null end,
    case when v_analytics_opt_in then p_utm_medium else null end,
    case when v_analytics_opt_in then p_utm_campaign else null end,
    case when v_analytics_opt_in then p_utm_content else null end,
    case when v_analytics_opt_in then p_utm_term else null end,
    case when v_analytics_opt_in then p_landing_page else null end,
    v_analytics_opt_in,
    case when v_analytics_opt_in then clock_timestamp() else null end
  )
  returning id into v_id;

  return v_id;
end;
$$;

revoke execute on function public.submit_public_consultation(
  text, text, text, text, date, text, text, text, boolean,
  text, text, text, text, text, text, text, boolean
) from public, anon, authenticated;
grant execute on function public.submit_public_consultation(
  text, text, text, text, date, text, text, text, boolean,
  text, text, text, text, text, text, text, boolean
) to anon, authenticated;

revoke execute on function public.submit_public_inquiry(
  text, text, text, text, text, text, text, boolean, text, uuid, uuid, text
) from public, anon, authenticated;
drop function public.submit_public_inquiry(
  text, text, text, text, text, text, text, boolean, text, uuid, uuid, text
);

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
  p_rate_limit_key text,
  p_outreach_ref text default null,
  p_utm_source text default null,
  p_utm_medium text default null,
  p_utm_campaign text default null,
  p_utm_content text default null,
  p_utm_term text default null,
  p_landing_page text default null,
  p_analytics_opt_in boolean default false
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
  v_analytics_opt_in boolean := coalesce(p_analytics_opt_in, false);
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
     or p_rate_limit_key !~ '^[0-9a-f]{64}$'
     or (p_outreach_ref is not null and p_outreach_ref !~ '^[A-Za-z0-9_-]{1,64}$')
     or (p_utm_source is not null and p_utm_source !~ '^[a-z0-9][a-z0-9._~-]{0,99}$')
     or (p_utm_medium is not null and p_utm_medium !~ '^[a-z0-9][a-z0-9._~-]{0,99}$')
     or (p_utm_campaign is not null and p_utm_campaign !~ '^[a-z0-9][a-z0-9._~-]{0,99}$')
     or (p_utm_content is not null and p_utm_content !~ '^[a-z0-9][a-z0-9._~-]{0,99}$')
     or (p_utm_term is not null and p_utm_term !~ '^[a-z0-9][a-z0-9._~-]{0,99}$')
     or (p_landing_page is not null and (
       char_length(p_landing_page) > 200
       or p_landing_page !~ '^/[A-Za-z0-9/_-]*$'
     )) then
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
    submission_request_id,
    outreach_ref,
    utm_source,
    utm_medium,
    utm_campaign,
    utm_content,
    utm_term,
    landing_page,
    analytics_opt_in,
    analytics_consented_at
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
    p_request_id,
    p_outreach_ref,
    case when v_analytics_opt_in then p_utm_source else null end,
    case when v_analytics_opt_in then p_utm_medium else null end,
    case when v_analytics_opt_in then p_utm_campaign else null end,
    case when v_analytics_opt_in then p_utm_content else null end,
    case when v_analytics_opt_in then p_utm_term else null end,
    case when v_analytics_opt_in then p_landing_page else null end,
    v_analytics_opt_in,
    case when v_analytics_opt_in then clock_timestamp() else null end
  );

  return jsonb_build_object(
    'status', 'accepted',
    'public_reference', v_public_reference,
    'replayed', false
  );
end;
$$;

revoke execute on function public.submit_public_inquiry(
  text, text, text, text, text, text, text, boolean, text, uuid, uuid, text,
  text, text, text, text, text, text, text, boolean
) from public, anon, authenticated;
grant execute on function public.submit_public_inquiry(
  text, text, text, text, text, text, text, boolean, text, uuid, uuid, text,
  text, text, text, text, text, text, text, boolean
) to service_role;

comment on schema analytics is
  'De-identified reporting boundary. Never place names, contact data, legal narratives, documents, or raw record IDs here.';
comment on table analytics.marketing_funnel_events is
  'Consent-filtered, trigger-generated funnel facts for aggregate PostHog warehouse analysis.';
comment on column public.inquiries.analytics_opt_in is
  'Optional website analytics choice, separate from mandatory inquiry-processing consent.';
comment on column public.consultation_requests.analytics_opt_in is
  'Optional website analytics choice, separate from mandatory consultation-processing consent.';

notify pgrst, 'reload schema';
