-- Duplicate-contact detection for secretary contact capture.
--
-- Before saving a new person, the secretary is shown existing firm contacts that
-- look like the same person (same phone, same email, same or similar name) so she
-- can pick the existing record or deliberately confirm "this is a new person".
--
-- The search is a controlled, firm-scoped SECURITY DEFINER function: it verifies
-- the caller is an authorized office user of the given firm and only ever returns
-- that firm's contacts, so one firm's contacts can never leak to another.

create or replace function public.search_contact_duplicates(
  p_firm_id uuid,
  p_name text,
  p_phone text default null,
  p_email text default null
)
returns table (
  id uuid,
  display_name text,
  contact_type public.contact_type,
  email text,
  phone text,
  match_reason text,
  score numeric
)
language plpgsql
stable
security definer
set search_path = pg_catalog, public
as $$
declare
  v_name text := lower(regexp_replace(trim(coalesce(p_name, '')), '\s+', ' ', 'g'));
  v_phone text := regexp_replace(coalesce(p_phone, ''), '[^0-9]', '', 'g');
  v_email text := lower(trim(coalesce(p_email, '')));
begin
  if auth.uid() is null
     or coalesce(((auth.jwt() ->> 'is_anonymous')::boolean), false) then
    raise exception 'Permanent office authentication is required'
      using errcode = 'insufficient_privilege';
  end if;

  if not public.has_firm_role(
       p_firm_id,
       array['firm_admin','managing_partner','partner','associate','paralegal','legal_secretary']::public.membership_role[]
     ) then
    raise exception 'Authorized office access is required to search contacts'
      using errcode = 'insufficient_privilege';
  end if;

  -- Nothing meaningful to match on.
  if char_length(v_name) < 2 and char_length(v_phone) < 3 and char_length(v_email) < 3 then
    return;
  end if;

  return query
  with candidate as (
    select
      c.id,
      c.display_name,
      c.contact_type,
      c.email,
      c.phone,
      regexp_replace(coalesce(c.phone, ''), '[^0-9]', '', 'g') as norm_phone,
      lower(trim(coalesce(c.email, ''))) as norm_email,
      lower(regexp_replace(trim(c.display_name), '\s+', ' ', 'g')) as norm_name
    from public.contacts c
    where c.firm_id = p_firm_id
  ),
  scored as (
    select
      candidate.id,
      candidate.display_name,
      candidate.contact_type,
      candidate.email,
      candidate.phone,
      case
        when v_phone <> '' and candidate.norm_phone = v_phone then 'Same phone number'
        when v_email <> '' and candidate.norm_email = v_email then 'Same email address'
        when v_name <> '' and candidate.norm_name = v_name then 'Same name'
        when v_name <> '' and (
          candidate.norm_name like '%' || v_name || '%'
          or v_name like '%' || candidate.norm_name || '%'
        ) then 'Similar name'
        else null
      end as match_reason,
      case
        when v_phone <> '' and candidate.norm_phone = v_phone then 0.97
        when v_email <> '' and candidate.norm_email = v_email then 0.96
        when v_name <> '' and candidate.norm_name = v_name then 0.90
        when v_name <> '' then 0.60
        else 0
      end as score
    from candidate
  )
  select scored.id, scored.display_name, scored.contact_type, scored.email, scored.phone, scored.match_reason, scored.score
  from scored
  where scored.match_reason is not null
  order by scored.score desc, scored.display_name asc
  limit 10;
end;
$$;

revoke all on function public.search_contact_duplicates(uuid, text, text, text)
  from public, anon, service_role;
grant execute on function public.search_contact_duplicates(uuid, text, text, text) to authenticated;
