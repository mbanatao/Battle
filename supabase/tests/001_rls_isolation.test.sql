begin;

create extension if not exists pgtap with schema extensions;
select plan(25);

-- Synthetic identities only. These UUIDs and records do not identify real people or matters.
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
    '10000000-0000-0000-0000-000000000001',
    'associate.one@example.test',
    'authenticated',
    'authenticated',
    '{"provider":"email","providers":["email"]}'::jsonb,
    '{"display_name":"Synthetic Associate One"}'::jsonb,
    now(),
    now()
  ),
  (
    '10000000-0000-0000-0000-000000000002',
    'partner.two@example.test',
    'authenticated',
    'authenticated',
    '{"provider":"email","providers":["email"]}'::jsonb,
    '{"display_name":"Synthetic Partner Two"}'::jsonb,
    now(),
    now()
  );

insert into public.firms (id, name, slug) values
  ('20000000-0000-0000-0000-000000000001', 'Synthetic Firm One', 'synthetic-firm-one'),
  ('20000000-0000-0000-0000-000000000002', 'Synthetic Firm Two', 'synthetic-firm-two'),
  ('20000000-0000-0000-0000-000000000003', 'Synthetic Rate Limit Firm', 'synthetic-rate-limit-firm');

insert into public.firm_memberships (firm_id, user_id, role, workspace_profile, status) values
  (
    '20000000-0000-0000-0000-000000000001',
    '10000000-0000-0000-0000-000000000001',
    'associate',
    'dan_desk',
    'active'
  ),
  (
    '20000000-0000-0000-0000-000000000002',
    '10000000-0000-0000-0000-000000000002',
    'partner',
    'role_default',
    'active'
  );

insert into public.inquiries (
  id, firm_id, full_name, email, preferred_contact, subject, message, consent_at
) values
  (
    '30000000-0000-0000-0000-000000000001',
    '20000000-0000-0000-0000-000000000001',
    'Synthetic Prospect One',
    'prospect.one@example.test',
    'email',
    'Synthetic inquiry one',
    'Fictional inquiry content created only for automated RLS testing.',
    now()
  ),
  (
    '30000000-0000-0000-0000-000000000002',
    '20000000-0000-0000-0000-000000000002',
    'Synthetic Prospect Two',
    'prospect.two@example.test',
    'email',
    'Synthetic inquiry two',
    'Fictional inquiry content created only for automated RLS testing.',
    now()
  );

insert into public.contacts (id, firm_id, contact_type, display_name) values
  (
    '40000000-0000-0000-0000-000000000001',
    '20000000-0000-0000-0000-000000000001',
    'person',
    'Synthetic Contact One'
  ),
  (
    '40000000-0000-0000-0000-000000000002',
    '20000000-0000-0000-0000-000000000002',
    'person',
    'Synthetic Contact Two'
  );

insert into public.matters (
  id, firm_id, matter_number, title, status, confidentiality_level
) values
  (
    '50000000-0000-0000-0000-000000000001',
    '20000000-0000-0000-0000-000000000001',
    'SYN-2026-001',
    'Assigned synthetic matter',
    'open',
    'restricted'
  ),
  (
    '50000000-0000-0000-0000-000000000002',
    '20000000-0000-0000-0000-000000000001',
    'SYN-2026-002',
    'Unassigned synthetic matter',
    'open',
    'restricted'
  ),
  (
    '50000000-0000-0000-0000-000000000003',
    '20000000-0000-0000-0000-000000000002',
    'SYN-2026-003',
    'Other firm synthetic matter',
    'open',
    'restricted'
  );

insert into public.matter_memberships (firm_id, matter_id, user_id, access_level) values (
  '20000000-0000-0000-0000-000000000001',
  '50000000-0000-0000-0000-000000000001',
  '10000000-0000-0000-0000-000000000001',
  'contributor'
);

select ok(
  not has_function_privilege(
    'anon',
    'public.submit_public_inquiry(text,text,text,text,text,text,text,boolean,text,uuid,uuid,text,text,text,text,text,text,text,text,boolean)',
    'EXECUTE'
  ),
  'anonymous callers cannot bypass the server route and execute the inquiry RPC directly'
);

select ok(
  not has_function_privilege(
    'authenticated',
    'public.submit_public_inquiry(text,text,text,text,text,text,text,boolean,text,uuid,uuid,text,text,text,text,text,text,text,text,boolean)',
    'EXECUTE'
  ),
  'authenticated callers cannot execute the service-only inquiry RPC directly'
);

select ok(
  has_function_privilege(
    'service_role',
    'public.submit_public_inquiry(text,text,text,text,text,text,text,boolean,text,uuid,uuid,text,text,text,text,text,text,text,text,boolean)',
    'EXECUTE'
  ),
  'the trusted server role can execute the inquiry RPC'
);

select ok(
  not has_table_privilege('anon', 'private.public_submission_rate_limits', 'SELECT'),
  'anonymous callers cannot read private rate-limit keys or counters'
);

set local role service_role;

create temporary table public_submission_results (
  attempt integer primary key,
  result jsonb not null
) on commit drop;

insert into public_submission_results (attempt, result) values
  (
    1,
    public.submit_public_inquiry(
      'synthetic-rate-limit-firm',
      'Synthetic Rate Prospect One',
      'rate.prospect.one@example.test',
      null,
      'email',
      'Synthetic rate inquiry one',
      'Fictional inquiry content created only for rate-limit testing.',
      true,
      'inquiry-consent-review-v1',
      '91000000-0000-4000-8000-000000000001',
      '92000000-0000-4000-8000-000000000001',
      repeat('b', 64)
    )
  ),
  (
    2,
    public.submit_public_inquiry(
      'synthetic-rate-limit-firm',
      'Synthetic Rate Prospect One',
      'rate.prospect.one@example.test',
      null,
      'email',
      'Synthetic rate inquiry one',
      'Fictional inquiry content created only for rate-limit testing.',
      true,
      'inquiry-consent-review-v1',
      '91000000-0000-4000-8000-000000000001',
      '92000000-0000-4000-8000-000000000002',
      repeat('b', 64)
    )
  ),
  (
    3,
    public.submit_public_inquiry(
      'synthetic-rate-limit-firm',
      'Synthetic Rate Prospect Two',
      'rate.prospect.two@example.test',
      null,
      'email',
      'Synthetic rate inquiry two',
      'Fictional inquiry content created only for rate-limit testing.',
      true,
      'inquiry-consent-review-v1',
      '91000000-0000-4000-8000-000000000002',
      '92000000-0000-4000-8000-000000000003',
      repeat('b', 64)
    )
  ),
  (
    4,
    public.submit_public_inquiry(
      'synthetic-rate-limit-firm',
      'Synthetic Rate Prospect Three',
      'rate.prospect.three@example.test',
      null,
      'email',
      'Synthetic rate inquiry three',
      'Fictional inquiry content created only for rate-limit testing.',
      true,
      'inquiry-consent-review-v1',
      '91000000-0000-4000-8000-000000000003',
      '92000000-0000-4000-8000-000000000004',
      repeat('b', 64)
    )
  ),
  (
    5,
    public.submit_public_inquiry(
      'synthetic-rate-limit-firm',
      'Synthetic Rate Prospect Four',
      'rate.prospect.four@example.test',
      null,
      'email',
      'Synthetic rate inquiry four',
      'Fictional inquiry content created only for rate-limit testing.',
      true,
      'inquiry-consent-review-v1',
      '91000000-0000-4000-8000-000000000004',
      '92000000-0000-4000-8000-000000000005',
      repeat('b', 64)
    )
  ),
  (
    6,
    public.submit_public_inquiry(
      'synthetic-rate-limit-firm',
      'Synthetic Rate Prospect Five',
      'rate.prospect.five@example.test',
      null,
      'email',
      'Synthetic rate inquiry five',
      'Fictional inquiry content created only for rate-limit testing.',
      true,
      'inquiry-consent-review-v1',
      '91000000-0000-4000-8000-000000000005',
      '92000000-0000-4000-8000-000000000006',
      repeat('b', 64)
    )
  ),
  (
    7,
    public.submit_public_inquiry(
      'synthetic-rate-limit-firm',
      'Synthetic Rate Prospect Six',
      'rate.prospect.six@example.test',
      null,
      'email',
      'Synthetic rate inquiry six',
      'Fictional inquiry content created only for rate-limit testing.',
      true,
      'inquiry-consent-review-v1',
      '91000000-0000-4000-8000-000000000006',
      '92000000-0000-4000-8000-000000000007',
      repeat('b', 64)
    )
  );

reset role;

select matches(
  (select result ->> 'public_reference' from public_submission_results where attempt = 1),
  '^INQ-[0-9A-F]{16}$',
  'accepted public inquiry receives a random non-sequential public reference'
);

select is(
  (select result ->> 'public_reference' from public_submission_results where attempt = 2),
  (select result ->> 'public_reference' from public_submission_results where attempt = 1),
  'an idempotent replay returns the original public reference'
);

select is(
  (
    select count(*)
    from public.inquiries
    where firm_id = '20000000-0000-0000-0000-000000000003'
  ),
  5::bigint,
  'idempotent replay and blocked attempts do not create duplicate inquiries'
);

select is(
  (select result ->> 'status' from public_submission_results where attempt = 7),
  'rate_limited',
  'the database blocks a sixth distinct submission inside the fixed window'
);

select is(
  (
    select request_count
    from private.public_submission_rate_limits
    where firm_id = '20000000-0000-0000-0000-000000000003'
      and route = 'public_inquiry'
      and source_key = repeat('b', 64)
  ),
  6,
  'the private database counter records the capped blocked attempt'
);

select is(
  (
    select consent_version
    from public.inquiries
    where submission_request_id = '92000000-0000-4000-8000-000000000001'
  ),
  'inquiry-consent-review-v1',
  'accepted inquiry records the exact review-draft consent version'
);

select is(
  (
    select metadata ->> 'request_id'
    from public.audit_events
    where entity_table = 'inquiries'
      and entity_id = (
        select id
        from public.inquiries
        where submission_request_id = '92000000-0000-4000-8000-000000000001'
      )
    order by id
    limit 1
  ),
  '92000000-0000-4000-8000-000000000001',
  'inquiry audit event carries the server request correlation ID without form contents'
);

set local role authenticated;
select set_config('request.jwt.claim.sub', '10000000-0000-0000-0000-000000000001', true);
select set_config('request.jwt.claim.role', 'authenticated', true);
select set_config(
  'request.jwt.claims',
  '{"sub":"10000000-0000-0000-0000-000000000001","role":"authenticated","aal":"aal1"}',
  true
);

select ok(
  public.is_firm_member('20000000-0000-0000-0000-000000000001'),
  'associate is recognized as an active member of their own firm'
);

select is(
  (
    select workspace_profile::text
    from public.firm_memberships
    where user_id = '10000000-0000-0000-0000-000000000001'
  ),
  'dan_desk',
  'associate can read their server-controlled workspace presentation'
);

update public.firm_memberships
set workspace_profile = 'role_default'
where user_id = '10000000-0000-0000-0000-000000000001';

select is(
  (
    select workspace_profile::text
    from public.firm_memberships
    where user_id = '10000000-0000-0000-0000-000000000001'
  ),
  'dan_desk',
  'associate cannot change their own workspace presentation'
);

select ok(
  not public.is_firm_member('20000000-0000-0000-0000-000000000002'),
  'associate is not recognized as a member of another firm'
);

select is(
  (select count(*) from public.firms),
  1::bigint,
  'firm RLS exposes only the authenticated user firm'
);

select is(
  (select count(*) from public.inquiries),
  1::bigint,
  'inquiry RLS blocks cross-firm prospect information'
);

select throws_ok(
  $$
    update public.inquiries
    set full_name = 'Changed Synthetic Prospect'
    where id = '30000000-0000-0000-0000-000000000001'
  $$,
  '23514',
  'Original public inquiry fields are immutable.',
  'staff cannot overwrite the original public submission'
);

update public.inquiries
set status = 'reviewing'
where id = '30000000-0000-0000-0000-000000000001';

select is(
  (
    select status::text
    from public.inquiries
    where id = '30000000-0000-0000-0000-000000000001'
  ),
  'reviewing',
  'authorized staff can still update operational inquiry fields'
);

select is(
  (select count(*) from public.contacts),
  1::bigint,
  'contact RLS blocks cross-firm contacts'
);

select is(
  (select count(*) from public.matters),
  1::bigint,
  'associate sees only explicitly assigned matters and no cross-firm matters'
);

select ok(
  exists (
    select 1
    from public.matters
    where id = '50000000-0000-0000-0000-000000000001'
  ),
  'assigned matter is visible'
);

select ok(
  not exists (
    select 1
    from public.matters
    where id = '50000000-0000-0000-0000-000000000002'
  ),
  'same-firm unassigned restricted matter is hidden from an associate'
);

select set_config('request.jwt.claim.sub', '10000000-0000-0000-0000-000000000002', true);
select set_config('request.jwt.claim.role', 'authenticated', true);

select set_config(
  'request.jwt.claims',
  '{"sub":"10000000-0000-0000-0000-000000000002","role":"authenticated","aal":"aal1"}',
  true
);

select is(
  (select count(*) from public.inquiries),
  1::bigint,
  'second firm member cannot read the first firm inquiry'
);

select is(
  (select count(*) from public.matters),
  1::bigint,
  'partner sees matters only inside their own firm'
);

select * from finish();
rollback;
