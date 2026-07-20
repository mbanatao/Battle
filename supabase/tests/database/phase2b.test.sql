begin;

select plan(7);

-- Schema tests for calendar integration (EPIC 021)
select has_table('public', 'calendar_connections', 'Table calendar_connections exists');

-- Schema tests for document generation (EPIC 023)
select has_table('public', 'document_templates', 'Table document_templates exists');
select has_table('public', 'document_template_versions', 'Table document_template_versions exists');
select has_table('public', 'document_generation_jobs', 'Table document_generation_jobs exists');

-- Schema tests for e-signatures (EPIC 025)
select has_table('public', 'signature_requests', 'Table signature_requests exists');

-- Setup test data
insert into public.firms (id, name, slug) values ('00000000-0000-0000-0000-000000000040', 'Phase 2B Firm', 'phase-2b-firm');
insert into auth.users (id, email) values ('10000000-0000-0000-0000-000000000040', 'lawyer_2b@test.com');
insert into auth.users (id, email) values ('10000000-0000-0000-0000-000000000041', 'lawyer_2b_other@test.com');

insert into public.firm_memberships (firm_id, user_id, role, status)
values ('00000000-0000-0000-0000-000000000040', '10000000-0000-0000-0000-000000000040', 'managing_partner', 'active');
insert into public.firm_memberships (firm_id, user_id, role, status)
values ('00000000-0000-0000-0000-000000000040', '10000000-0000-0000-0000-000000000041', 'associate', 'active');

-- Switch to first user
select set_config('request.jwt.claims', '{"sub": "10000000-0000-0000-0000-000000000040"}', true);
select set_config('role', 'authenticated', true);

insert into public.calendar_connections (firm_id, user_id, provider, provider_account_id)
values ('00000000-0000-0000-0000-000000000040', '10000000-0000-0000-0000-000000000040', 'microsoft_graph', 'lawyer_2b@test.com');

-- Check RLS on calendar connections (can see own)
select results_eq(
  $$ select count(*)::int from public.calendar_connections $$,
  $$ values (1::int) $$,
  'User can see their own calendar connection'
);

-- Switch to second user
select set_config('request.jwt.claims', '{"sub": "10000000-0000-0000-0000-000000000041"}', true);

-- Check RLS on calendar connections (cannot see others)
select results_eq(
  $$ select count(*)::int from public.calendar_connections $$,
  $$ values (0::int) $$,
  'User cannot see other users calendar connections'
);

select * from finish();
rollback;
