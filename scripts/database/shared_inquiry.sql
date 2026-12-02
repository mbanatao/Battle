-- Keep the protected original inside the office's private schema. The web
-- server receives a high-entropy office credential and a publishable key.
create table batalla_private.inquiry_credential (
  singleton boolean primary key default true check (singleton),
  digest bytea not null check (octet_length(digest) = 32)
);
alter table batalla_private.inquiry_credential enable row level security;
revoke all on batalla_private.inquiry_credential from public, anon, authenticated, service_role;

alter function batalla.submit_public_inquiry(text,text,text,text,text,text,text,boolean,text,uuid,uuid,text)
  set schema batalla_private;

create function batalla.submit_public_inquiry(
  p_firm_slug text, p_full_name text, p_email text, p_phone text,
  p_preferred_contact text, p_subject text, p_message text, p_consent boolean,
  p_consent_version text, p_idempotency_key uuid, p_request_id uuid, p_rate_limit_key text
) returns jsonb
language plpgsql security definer set search_path = ''
as $$
declare
  credential text := current_setting('request.headers', true)::jsonb ->> 'x-batalla-inquiry';
begin
  if credential is null or length(credential) <> 64 or not exists (
    select 1 from batalla_private.inquiry_credential c
    where c.digest = extensions.digest(credential, 'sha256')
  ) then
    raise exception 'Office submission credential required' using errcode = '42501';
  end if;
  return batalla_private.submit_public_inquiry(p_firm_slug, p_full_name, p_email, p_phone,
    p_preferred_contact, p_subject, p_message, p_consent, p_consent_version,
    p_idempotency_key, p_request_id, p_rate_limit_key);
end;
$$;
revoke all on function batalla.submit_public_inquiry(text,text,text,text,text,text,text,boolean,text,uuid,uuid,text) from public, authenticated;
grant execute on function batalla.submit_public_inquiry(text,text,text,text,text,text,text,boolean,text,uuid,uuid,text) to anon;
