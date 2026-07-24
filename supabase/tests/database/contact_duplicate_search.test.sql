begin;

select plan(13);

-- Controlled surface exists.
select has_function(
  'public', 'search_contact_duplicates',
  array['uuid', 'text', 'text', 'text'],
  'controlled duplicate-search function exists'
);

-- Fixtures: firm A (operating firm) and firm B (isolation probe).
insert into public.firms (id, name, slug) values
  ('30000000-0000-0000-0000-0000000000a0', 'Duplicate Firm A', 'dup-firm-a'),
  ('30000000-0000-0000-0000-0000000000b0', 'Duplicate Firm B', 'dup-firm-b');

insert into auth.users (id, email) values
  ('30000000-0000-0000-0000-0000000000a1', 'secretary.a@test.com'),
  ('30000000-0000-0000-0000-0000000000a4', 'billing.a@test.com'),
  ('30000000-0000-0000-0000-0000000000b1', 'partner.b@test.com'),
  ('30000000-0000-0000-0000-0000000000c1', 'outsider@test.com');

insert into public.firm_memberships (firm_id, user_id, role, status) values
  ('30000000-0000-0000-0000-0000000000a0', '30000000-0000-0000-0000-0000000000a1', 'legal_secretary', 'active'),
  ('30000000-0000-0000-0000-0000000000a0', '30000000-0000-0000-0000-0000000000a4', 'billing', 'active'),
  ('30000000-0000-0000-0000-0000000000b0', '30000000-0000-0000-0000-0000000000b1', 'managing_partner', 'active');

-- Firm A contacts (created via elevated path to bypass RLS for fixture setup).
insert into public.contacts (id, firm_id, contact_type, display_name, email, phone, created_by) values
  ('30000000-0000-0000-0000-00000000c001', '30000000-0000-0000-0000-0000000000a0', 'person',
   'Maria Santos', 'maria.santos@example.com', '0917-123-4567', '30000000-0000-0000-0000-0000000000a1'),
  ('30000000-0000-0000-0000-00000000c002', '30000000-0000-0000-0000-0000000000a0', 'person',
   'Jose Reyes', 'jose@example.com', '0928 000 1111', '30000000-0000-0000-0000-0000000000a1');

-- Firm B contact that must never surface to firm A.
insert into public.contacts (id, firm_id, contact_type, display_name, email, phone, created_by) values
  ('30000000-0000-0000-0000-00000000c003', '30000000-0000-0000-0000-0000000000b0', 'person',
   'Maria Santos', 'maria.santos@example.com', '0917-123-4567', '30000000-0000-0000-0000-0000000000b1');

select set_config('role', 'authenticated', true);

create or replace function pg_temp.act_as(p_user uuid, p_anon boolean default false)
returns void language sql as $$
  select set_config(
    'request.jwt.claims',
    json_build_object('sub', p_user::text, 'is_anonymous', p_anon)::text,
    true
  );
$$;

-- Secretary of firm A: same phone number is the strongest signal.
select pg_temp.act_as('30000000-0000-0000-0000-0000000000a1');
select results_eq(
  $$ select id, match_reason from public.search_contact_duplicates(
       '30000000-0000-0000-0000-0000000000a0', 'Someone Else', '(0917) 123 4567', null
     ) $$,
  $$ values ('30000000-0000-0000-0000-00000000c001'::uuid, 'Same phone number') $$,
  'a matching phone number surfaces the existing person regardless of typed name'
);

-- Same email address, differently cased/spaced.
select results_eq(
  $$ select id, match_reason from public.search_contact_duplicates(
       '30000000-0000-0000-0000-0000000000a0', 'Someone Else', null, '  MARIA.SANTOS@EXAMPLE.COM '
     ) $$,
  $$ values ('30000000-0000-0000-0000-00000000c001'::uuid, 'Same email address') $$,
  'a matching email surfaces the existing person case-insensitively'
);

-- Exact name (normalized spacing/case) is reported as the same name.
select results_eq(
  $$ select id, match_reason from public.search_contact_duplicates(
       '30000000-0000-0000-0000-0000000000a0', '  maria   santos ', null, null
     ) $$,
  $$ values ('30000000-0000-0000-0000-00000000c001'::uuid, 'Same name') $$,
  'a normalized exact name is reported as the same name'
);

-- Partial / similar name is reported, but only as a weaker "similar name".
select results_eq(
  $$ select match_reason from public.search_contact_duplicates(
       '30000000-0000-0000-0000-0000000000a0', 'Maria', null, null
     ) $$,
  $$ values ('Similar name') $$,
  'a partial name is offered as a similar-name candidate'
);

-- A caller who matches nothing gets no candidates.
select is_empty(
  $$ select * from public.search_contact_duplicates(
       '30000000-0000-0000-0000-0000000000a0', 'Nobody Byname', '000', 'no-one@nowhere.test'
     ) $$,
  'a genuinely new person returns no candidates'
);

-- Too little to search on returns nothing (mirrors the UI guard).
select is_empty(
  $$ select * from public.search_contact_duplicates(
       '30000000-0000-0000-0000-0000000000a0', 'a', '', ''
     ) $$,
  'an empty/too-short query returns no candidates'
);

-- Cross-firm isolation: firm A search never returns firm B's identical contact.
select results_eq(
  $$ select count(*)::integer from public.search_contact_duplicates(
       '30000000-0000-0000-0000-0000000000a0', 'Maria Santos', '0917-123-4567', 'maria.santos@example.com'
     ) $$,
  $$ values (1::integer) $$,
  'an identical person in another firm is never returned to firm A'
);

-- A firm A user cannot search another firm's contacts at all.
select throws_ok(
  $$ select * from public.search_contact_duplicates(
       '30000000-0000-0000-0000-0000000000b0', 'Maria Santos', null, null
     ) $$,
  '42501', null,
  'an office user cannot run the search scoped to a firm they do not belong to'
);

-- A role outside the office set (billing) cannot search contacts.
select pg_temp.act_as('30000000-0000-0000-0000-0000000000a4');
select throws_ok(
  $$ select * from public.search_contact_duplicates(
       '30000000-0000-0000-0000-0000000000a0', 'Maria Santos', null, null
     ) $$,
  '42501', null,
  'a role outside the office set cannot search for contacts'
);

-- A user who belongs to no firm cannot search.
select pg_temp.act_as('30000000-0000-0000-0000-0000000000c1');
select throws_ok(
  $$ select * from public.search_contact_duplicates(
       '30000000-0000-0000-0000-0000000000a0', 'Maria Santos', null, null
     ) $$,
  '42501', null,
  'a non-member cannot search a firm''s contacts'
);

-- Anonymous identities cannot search at all.
select pg_temp.act_as('30000000-0000-0000-0000-0000000000a1', true);
select throws_ok(
  $$ select * from public.search_contact_duplicates(
       '30000000-0000-0000-0000-0000000000a0', 'Maria Santos', null, null
     ) $$,
  '42501', null,
  'anonymous identities cannot search for contacts'
);

-- Execute privilege is granted to authenticated only, not to anon/public/service_role.
select set_config('role', 'postgres', true);
select results_eq(
  $$ select bool_or(has_function_privilege(grantee, 'public.search_contact_duplicates(uuid, text, text, text)', 'execute'))
     from (values ('anon'), ('service_role')) as g(grantee) $$,
  $$ values (false) $$,
  'neither anon nor service_role may execute the duplicate search'
);

select * from finish();
rollback;
