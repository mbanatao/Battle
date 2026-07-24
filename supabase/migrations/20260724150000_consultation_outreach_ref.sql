-- PostHog outreach attribution: persist an anonymous outreach reference on the
-- public consultation record.
--
-- The `outreach_ref` is an opaque token from an individually tracked outreach
-- link (e.g. `?ref=7KQ2`). It is anonymous by construction: the CHECK constraint
-- restricts it to a short URL-safe token, which structurally excludes email
-- addresses and formatted telephone numbers. No personal data is stored here.
--
-- The public submission RPC gains a trailing `p_outreach_ref` parameter with a
-- default of null so existing callers (which omit it) keep working. The old
-- 9-argument signature is dropped and recreated as a single 10-argument
-- function so PostgREST resolves the call unambiguously.

alter table public.consultation_requests
  add column if not exists outreach_ref text
  check (outreach_ref is null or outreach_ref ~ '^[A-Za-z0-9_-]{1,64}$');

-- Drop the previous signature (and its grants) before recreating with the added
-- optional parameter.
drop function if exists public.submit_public_consultation(
  text, text, text, text, date, text, text, text, boolean
);

create or replace function public.submit_public_consultation(
  p_firm_slug text,
  p_full_name text,
  p_email text,
  p_phone text,
  p_requested_date date,
  p_requested_time_window text,
  p_consultation_mode text,
  p_notes text,
  p_consent boolean,
  p_outreach_ref text default null
)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_firm_id uuid;
  v_id uuid;
  v_outreach_ref text;
begin
  if p_consent is not true then
    raise exception 'Consent is required';
  end if;

  if p_requested_date < current_date
     or p_consultation_mode not in ('office', 'video', 'phone')
     or char_length(trim(p_full_name)) not between 2 and 150
     or char_length(trim(p_requested_time_window)) not between 2 and 80 then
    raise exception 'Invalid consultation request';
  end if;

  -- Accept the outreach reference only when it is a safe, opaque token; any
  -- other value is discarded rather than trusted or stored.
  v_outreach_ref := nullif(trim(coalesce(p_outreach_ref, '')), '');
  if v_outreach_ref is not null and v_outreach_ref !~ '^[A-Za-z0-9_-]{1,64}$' then
    v_outreach_ref := null;
  end if;

  select id into v_firm_id from public.firms where slug = p_firm_slug and status = 'active';
  if v_firm_id is null then
    raise exception 'Firm not found';
  end if;

  insert into public.consultation_requests (
    firm_id, full_name, email, phone, requested_date, requested_time_window,
    consultation_mode, notes, consent_at, outreach_ref
  ) values (
    v_firm_id, trim(p_full_name), lower(trim(p_email)), nullif(trim(p_phone), ''),
    p_requested_date, trim(p_requested_time_window), p_consultation_mode,
    nullif(trim(p_notes), ''), now(), v_outreach_ref
  ) returning id into v_id;

  return v_id;
end;
$$;

revoke all on function public.submit_public_consultation(
  text, text, text, text, date, text, text, text, boolean, text
) from public;
grant execute on function public.submit_public_consultation(
  text, text, text, text, date, text, text, text, boolean, text
) to anon, authenticated;
