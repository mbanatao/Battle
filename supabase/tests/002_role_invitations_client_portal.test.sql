begin;

create extension if not exists pgtap with schema extensions;
select plan(20);

-- Synthetic identities only. No record in this test represents a real person or matter.
insert into auth.users (
  id,
  email,
  aud,
  role,
  raw_app_meta_data,
  raw_user_meta_data,
  created_at,
  updated_at
) values
  (
    '11000000-0000-0000-0000-000000000001',
    'portal.admin@example.test',
    'authenticated',
    'authenticated',
    '{"provider":"email","providers":["email"]}'::jsonb,
    '{"display_name":"Synthetic Portal Admin"}'::jsonb,
    now(),
    now()
  ),
  (
    '11000000-0000-0000-0000-000000000002',
    'invited.associate@example.test',
    'authenticated',
    'authenticated',
    '{"provider":"email","providers":["email"]}'::jsonb,
    '{}'::jsonb,
    now(),
    now()
  ),
  (
    '11000000-0000-0000-0000-000000000003',
    'client.one@example.test',
    'authenticated',
    'authenticated',
    '{"provider":"email","providers":["email"]}'::jsonb,
    '{}'::jsonb,
    now(),
    now()
  ),
  (
    '11000000-0000-0000-0000-000000000004',
    'client.two@example.test',
    'authenticated',
    'authenticated',
    '{"provider":"email","providers":["email"]}'::jsonb,
    '{}'::jsonb,
    now(),
    now()
  );

insert into public.firms (id, name, slug) values
  ('21000000-0000-0000-0000-000000000001', 'Synthetic Portal Firm', 'synthetic-portal-firm');

insert into public.firm_memberships (
  firm_id,
  user_id,
  role,
  workspace_profile,
  status
) values (
  '21000000-0000-0000-0000-000000000001',
  '11000000-0000-0000-0000-000000000001',
  'managing_partner',
  'executive_command_center',
  'active'
);

insert into public.matters (
  id,
  firm_id,
  matter_number,
  title,
  status,
  practice_area,
  responsible_lawyer_id,
  confidentiality_level
) values (
  '51000000-0000-0000-0000-000000000001',
  '21000000-0000-0000-0000-000000000001',
  'SYN-PORTAL-001',
  'Synthetic portal matter',
  'open',
  'Synthetic practice',
  '11000000-0000-0000-0000-000000000001',
  'restricted'
);

select ok(
  not has_function_privilege('anon', 'public.claim_firm_invitation()', 'EXECUTE'),
  'anonymous requests cannot claim office invitations'
);

select ok(
  has_function_privilege('authenticated', 'public.claim_firm_invitation()', 'EXECUTE'),
  'permanent authenticated users can claim a matching office invitation'
);

select ok(
  not has_function_privilege('anon', 'public.claim_portal_access()', 'EXECUTE'),
  'anonymous requests cannot claim client portal access'
);

select ok(
  has_function_privilege('authenticated', 'public.claim_portal_access()', 'EXECUTE'),
  'permanent authenticated users can claim a matching portal grant'
);

set local role authenticated;
select set_config('request.jwt.claim.sub', '11000000-0000-0000-0000-000000000001', true);
select set_config('request.jwt.claim.role', 'authenticated', true);
select set_config(
  'request.jwt.claims',
  '{"sub":"11000000-0000-0000-0000-000000000001","email":"portal.admin@example.test","role":"authenticated","aal":"aal1","is_anonymous":false}',
  true
);

insert into public.firm_invitations (
  firm_id,
  email,
  display_name,
  role,
  workspace_profile,
  invited_by
) values (
  '21000000-0000-0000-0000-000000000001',
  'invited.associate@example.test',
  'Synthetic Invited Associate',
  'associate',
  'dan_desk',
  '11000000-0000-0000-0000-000000000001'
);

select is(
  (select count(*) from public.firm_invitations where status = 'pending'),
  1::bigint,
  'a managing partner can invite a standard office role at AAL1'
);

select throws_ok(
  $$
    insert into public.firm_invitations (
      firm_id, email, display_name, role, workspace_profile, invited_by
    ) values (
      '21000000-0000-0000-0000-000000000001',
      'new.partner@example.test',
      'Synthetic New Partner',
      'partner',
      'executive_command_center',
      '11000000-0000-0000-0000-000000000001'
    )
  $$,
  '42501',
  'new row violates row-level security policy for table "firm_invitations"',
  'privileged office roles require AAL2 invitation approval'
);

insert into public.portal_access_grants (
  firm_id,
  matter_id,
  email,
  display_name,
  granted_by
) values (
  '21000000-0000-0000-0000-000000000001',
  '51000000-0000-0000-0000-000000000001',
  'client.one@example.test',
  'Synthetic Client One',
  '11000000-0000-0000-0000-000000000001'
);

select is(
  (select count(*) from public.portal_access_grants where status = 'pending'),
  1::bigint,
  'the matter manager can create one pending client portal grant'
);

select set_config('request.jwt.claim.sub', '11000000-0000-0000-0000-000000000002', true);
select set_config(
  'request.jwt.claims',
  '{"sub":"11000000-0000-0000-0000-000000000002","email":"invited.associate@example.test","role":"authenticated","aal":"aal1","is_anonymous":false}',
  true
);

select isnt(
  public.claim_firm_invitation(),
  null::jsonb,
  'the exact invited email can claim its office membership'
);

select is(
  (
    select role::text || ':' || workspace_profile::text || ':' || status::text
    from public.firm_memberships
    where user_id = '11000000-0000-0000-0000-000000000002'
  ),
  'associate:dan_desk:active',
  'claiming activates the intended role and workspace without client-style access'
);

select set_config('request.jwt.claim.sub', '11000000-0000-0000-0000-000000000003', true);
select set_config(
  'request.jwt.claims',
  '{"sub":"11000000-0000-0000-0000-000000000003","email":"client.one@example.test","role":"authenticated","aal":"aal1","is_anonymous":false}',
  true
);

select is(
  public.claim_portal_access(),
  1,
  'a client claims the grant matching the verified JWT email'
);

select is(
  (select count(*) from public.portal_matter_cards),
  1::bigint,
  'the client sees exactly the explicitly granted safe matter card'
);

select is(
  (select count(*) from public.matters),
  0::bigint,
  'portal access never grants visibility into the internal matter table'
);

select lives_ok(
  $$
    insert into public.portal_messages (grant_id, sender_user_id, sender_kind, body)
    select id, auth.uid(), 'client', 'Synthetic client portal message.'
    from public.portal_access_grants
    where matter_id = '51000000-0000-0000-0000-000000000001'
  $$,
  'the client can append a message to their own active grant'
);

select throws_ok(
  $$
    insert into public.portal_messages (grant_id, sender_user_id, sender_kind, body)
    select id, auth.uid(), 'office', 'Spoofed office response.'
    from public.portal_access_grants
    where matter_id = '51000000-0000-0000-0000-000000000001'
  $$,
  '42501',
  'new row violates row-level security policy for table "portal_messages"',
  'a client cannot impersonate an office sender'
);

select set_config('request.jwt.claim.sub', '11000000-0000-0000-0000-000000000004', true);
select set_config(
  'request.jwt.claims',
  '{"sub":"11000000-0000-0000-0000-000000000004","email":"client.two@example.test","role":"authenticated","aal":"aal1","is_anonymous":false}',
  true
);

select is(
  public.claim_portal_access(),
  0,
  'an email without a grant cannot claim portal access'
);

select is(
  (select count(*) from public.portal_matter_cards),
  0::bigint,
  'an unrelated client cannot see another client matter card'
);

select is(
  (select count(*) from public.portal_messages),
  0::bigint,
  'an unrelated client cannot read another client thread'
);

select set_config('request.jwt.claim.sub', '11000000-0000-0000-0000-000000000001', true);
select set_config(
  'request.jwt.claims',
  '{"sub":"11000000-0000-0000-0000-000000000001","email":"portal.admin@example.test","role":"authenticated","aal":"aal1","is_anonymous":false}',
  true
);

select is(
  (select count(*) from public.portal_messages where sender_kind = 'client'),
  1::bigint,
  'authorized office staff can read the client message for an accessible matter'
);

select lives_ok(
  $$
    insert into public.portal_messages (grant_id, sender_user_id, sender_kind, body)
    select id, auth.uid(), 'office', 'Synthetic office portal response.'
    from public.portal_access_grants
    where matter_id = '51000000-0000-0000-0000-000000000001'
  $$,
  'authorized office staff can append a response to the portal thread'
);

select ok(
  not has_table_privilege('authenticated', 'public.portal_messages', 'UPDATE'),
  'portal messages remain append-only for every authenticated user'
);

select * from finish();
rollback;
