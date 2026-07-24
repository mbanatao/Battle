begin;

select plan(19);

-- ---------------------------------------------------------------------------
-- Schema + function shape
-- ---------------------------------------------------------------------------
select has_column(
  'public', 'consultation_requests', 'outreach_ref',
  'consultation_requests gains the anonymous outreach_ref column'
);

select has_function(
  'public',
  'submit_public_consultation',
  array['text','text','text','text','date','text','text','text','boolean','text'],
  'submit_public_consultation now accepts the optional outreach ref parameter'
);

select hasnt_function(
  'public',
  'submit_public_consultation',
  array['text','text','text','text','date','text','text','text','boolean'],
  'the previous 9-argument overload is removed so resolution stays unambiguous'
);

select results_eq(
  $$ select count(*)::integer from pg_proc
     where proname = 'submit_public_consultation'
       and pronamespace = 'public'::regnamespace $$,
  $$ values (1::integer) $$,
  'exactly one submit_public_consultation function exists'
);

-- ---------------------------------------------------------------------------
-- Fixtures
-- ---------------------------------------------------------------------------
insert into public.firms (id, name, slug)
values ('00000000-0000-0000-0000-0000000000ab', 'Ref Test Firm', 'ref-test-firm');

-- ---------------------------------------------------------------------------
-- Anonymous submission permissions remain correct, and existing 9-argument
-- callers stay compatible via the defaulted parameter.
-- ---------------------------------------------------------------------------
select set_config('role', 'anon', true);
select set_config('request.jwt.claims', '{"role":"anon","is_anonymous":true}', true);

select lives_ok(
  $$ select public.submit_public_consultation(
       'ref-test-firm', 'Synthetic Nine', 'nine@example.test', null,
       current_date + 1, 'Morning', 'office', 'Synthetic notes', true
     ) $$,
  'existing 9-argument callers remain compatible (parameter defaults to null)'
);

select lives_ok(
  $$ select public.submit_public_consultation(
       'ref-test-firm', 'Synthetic Valid', 'valid@example.test', null,
       current_date + 1, 'Afternoon', 'video', null, true, '7KQ2'
     ) $$,
  'anonymous submission with a valid outreach ref is accepted'
);

select lives_ok(
  $$ select public.submit_public_consultation(
       'ref-test-firm', 'Synthetic Bad', 'bad@example.test', null,
       current_date + 1, 'Morning', 'office', null, true, 'not a valid ref!!'
     ) $$,
  'a malformed outreach ref does not reject the submission'
);

select lives_ok(
  $$ select public.submit_public_consultation(
       'ref-test-firm', 'Synthetic Long', 'long@example.test', null,
       current_date + 1, 'Morning', 'office', null, true, repeat('a', 65)
     ) $$,
  'an over-long outreach ref does not reject the submission'
);

-- ---------------------------------------------------------------------------
-- Stored values (read back with elevated privileges; the RPC is definer-owned)
-- ---------------------------------------------------------------------------
select set_config('role', 'postgres', true);

select results_eq(
  $$ select outreach_ref from public.consultation_requests where email = 'nine@example.test' $$,
  $$ values (null::text) $$,
  'omitting the ref stores null'
);

select results_eq(
  $$ select outreach_ref from public.consultation_requests where email = 'valid@example.test' $$,
  $$ values ('7KQ2'::text) $$,
  'a valid outreach ref is saved verbatim'
);

select results_eq(
  $$ select outreach_ref from public.consultation_requests where email = 'bad@example.test' $$,
  $$ values (null::text) $$,
  'a malformed outreach ref is removed (stored as null)'
);

select results_eq(
  $$ select outreach_ref from public.consultation_requests where email = 'long@example.test' $$,
  $$ values (null::text) $$,
  'an over-long outreach ref is removed (stored as null)'
);

-- The column CHECK constraint rejects an invalid ref written directly.
select throws_ok(
  $$ insert into public.consultation_requests (
       firm_id, full_name, email, requested_date, requested_time_window,
       consultation_mode, consent_at, outreach_ref
     ) values (
       '00000000-0000-0000-0000-0000000000ab', 'Direct Writer', 'direct@example.test',
       current_date + 1, 'Morning', 'office', now(), 'not valid!!'
     ) $$,
  '23514',
  null,
  'the outreach_ref CHECK constraint rejects a malformed value written directly'
);

-- ---------------------------------------------------------------------------
-- No unintended grant or RLS changes
-- ---------------------------------------------------------------------------
select ok(
  has_function_privilege(
    'anon',
    'public.submit_public_consultation(text,text,text,text,date,text,text,text,boolean,text)',
    'EXECUTE'
  ),
  'anon retains EXECUTE on the consultation RPC'
);

select ok(
  has_function_privilege(
    'authenticated',
    'public.submit_public_consultation(text,text,text,text,date,text,text,text,boolean,text)',
    'EXECUTE'
  ),
  'authenticated retains EXECUTE on the consultation RPC'
);

select ok(
  not has_function_privilege(
    'public',
    'public.submit_public_consultation(text,text,text,text,date,text,text,text,boolean,text)',
    'EXECUTE'
  ),
  'PUBLIC is not granted EXECUTE on the consultation RPC'
);

select ok(
  (select relrowsecurity from pg_class where oid = 'public.consultation_requests'::regclass),
  'row level security remains enabled on consultation_requests'
);

select ok(
  has_table_privilege('authenticated', 'public.consultation_requests', 'UPDATE'),
  'authenticated retains its pre-existing UPDATE grant on consultation_requests'
);

select policies_are(
  'public',
  'consultation_requests',
  array['consultations_select_member', 'consultations_update_team', 'require_permanent_user'],
  'the existing consultation_requests RLS policies are unchanged'
);

select * from finish();
rollback;
