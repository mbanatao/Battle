begin;

select plan(36);

select has_schema('analytics', 'analytics schema exists');
select has_table('analytics', 'marketing_funnel_events', 'de-identified funnel table exists');
select has_column('public', 'inquiries', 'analytics_opt_in', 'inquiries record separate analytics consent');
select has_column('public', 'consultation_requests', 'analytics_opt_in', 'consultations record separate analytics consent');

select ok(
  exists (select 1 from pg_roles where rolname = 'posthog_warehouse_reader'),
  'dedicated PostHog warehouse reader role exists'
);
select ok(
  not (select rolcanlogin from pg_roles where rolname = 'posthog_warehouse_reader'),
  'warehouse reader remains NOLOGIN until an out-of-band credential is provisioned'
);
select ok(
  has_schema_privilege('posthog_warehouse_reader', 'analytics', 'USAGE'),
  'warehouse reader can use only the reporting schema'
);
select ok(
  has_table_privilege('posthog_warehouse_reader', 'analytics.marketing_funnel_events', 'SELECT'),
  'warehouse reader can select de-identified funnel facts'
);
select ok(
  not has_table_privilege('posthog_warehouse_reader', 'analytics.marketing_funnel_events', 'INSERT'),
  'warehouse reader cannot mutate funnel facts'
);

select has_function(
  'public',
  'submit_public_consultation',
  array[
    'text','text','text','text','date','text','text','text','boolean',
    'text','text','text','text','text','text','text','boolean'
  ],
  'consultation RPC accepts privacy-safe attribution'
);
select hasnt_function(
  'public',
  'submit_public_consultation',
  array['text','text','text','text','date','text','text','text','boolean'],
  'legacy consultation overload is removed to avoid ambiguous resolution'
);
select has_function(
  'public',
  'submit_public_inquiry',
  array[
    'text','text','text','text','text','text','text','boolean','text','uuid','uuid','text',
    'text','text','text','text','text','text','text','boolean'
  ],
  'inquiry RPC accepts privacy-safe attribution'
);
select hasnt_function(
  'public',
  'submit_public_inquiry',
  array['text','text','text','text','text','text','text','boolean','text','uuid','uuid','text'],
  'legacy inquiry overload is removed to avoid ambiguous resolution'
);

insert into public.firms (id, name, slug)
values ('00000000-0000-0000-0000-0000000000ac', 'Analytics Test Firm', 'analytics-test-firm');

select set_config('role', 'anon', true);
select set_config('request.jwt.claims', '{"role":"anon","is_anonymous":true}', true);
select lives_ok(
  $$ select public.submit_public_consultation(
       'analytics-test-firm', 'Synthetic Legacy', 'legacy@example.test', null,
       current_date + 1, 'Morning', 'office', null, true
     ) $$,
  'existing nine-argument consultation callers remain compatible via defaults'
);

select set_config('role', 'service_role', true);
select set_config('request.jwt.claims', '{"role":"service_role"}', true);
select lives_ok(
  $$ select public.submit_public_inquiry(
       'analytics-test-firm', 'Synthetic Inquiry', 'inquiry@example.test', null,
       'email', 'Synthetic subject', 'Synthetic factual summary for testing only.', true,
       'privacy-test-v1',
       '10000000-0000-0000-0000-000000000001',
       '20000000-0000-0000-0000-000000000001',
       repeat('a', 64)
     ) $$,
  'existing twelve-argument inquiry callers remain compatible via defaults'
);

select set_config('role', 'anon', true);
select lives_ok(
  $$ select public.submit_public_consultation(
       'analytics-test-firm', 'Synthetic Consented', 'consented@example.test', null,
       current_date + 2, 'Afternoon', 'video', null, true,
       'SAFE_REF_1', 'direct-outreach', 'outreach', 'privacy-test', 'hero-a', 'civil',
       '/book', true
     ) $$,
  'consented consultation accepts constrained attribution'
);

select set_config('role', 'postgres', true);
select results_eq(
  $$ select count(*)::integer
     from analytics.marketing_funnel_events
     where utm_campaign = 'privacy-test' $$,
  $$ values (1::integer) $$,
  'consented submission creates exactly one mirror event'
);
select results_eq(
  $$ select event_name
     from analytics.marketing_funnel_events
     where utm_campaign = 'privacy-test' $$,
  $$ values ('consultation_submitted'::text) $$,
  'mirror event records only the funnel transition'
);
select ok(
  exists (
    select 1
    from analytics.marketing_funnel_events
    where utm_campaign = 'privacy-test'
      and source_record_hash ~ '^[0-9a-f]{64}$'
  ),
  'mirror uses a one-way source-record hash instead of a raw UUID'
);

select set_config('role', 'anon', true);
select lives_ok(
  $$ select public.submit_public_consultation(
       'analytics-test-firm', 'Synthetic Declined', 'declined@example.test', null,
       current_date + 3, 'Morning', 'phone', null, true,
       'SAFE_REF_2', 'direct-outreach', 'outreach', 'privacy-test', null, null,
       '/book', false
     ) $$,
  'declined analytics still permits the first-party consultation submission'
);

select set_config('role', 'postgres', true);
select results_eq(
  $$ select count(*)::integer
     from analytics.marketing_funnel_events
     where utm_campaign = 'privacy-test' $$,
  $$ values (1::integer) $$,
  'declined analytics creates no additional mirror event'
);

select hasnt_column('analytics', 'marketing_funnel_events', 'full_name', 'mirror excludes names');
select hasnt_column('analytics', 'marketing_funnel_events', 'email', 'mirror excludes email');
select hasnt_column('analytics', 'marketing_funnel_events', 'phone', 'mirror excludes telephone numbers');
select hasnt_column('analytics', 'marketing_funnel_events', 'message', 'mirror excludes inquiry narratives');
select hasnt_column('analytics', 'marketing_funnel_events', 'notes', 'mirror excludes consultation notes');

select ok(
  (select relrowsecurity from pg_class where oid = 'analytics.marketing_funnel_events'::regclass),
  'row level security is enabled on the mirror table'
);
select ok(
  not has_table_privilege('anon', 'analytics.marketing_funnel_events', 'SELECT'),
  'anon cannot read analytics mirror rows'
);
select ok(
  not has_table_privilege('authenticated', 'analytics.marketing_funnel_events', 'SELECT'),
  'authenticated users cannot read analytics mirror rows'
);
select ok(
  has_table_privilege('service_role', 'analytics.marketing_funnel_events', 'SELECT'),
  'service role can support controlled analytics export'
);

select throws_ok(
  $$ insert into public.consultation_requests (
       firm_id, full_name, email, requested_date, requested_time_window,
       consultation_mode, consent_at, outreach_ref
     ) values (
       '00000000-0000-0000-0000-0000000000ac', 'Synthetic Invalid',
       'invalid@example.test', current_date + 4, 'Morning', 'office', now(),
       'not a safe ref'
     ) $$,
  '23514',
  null,
  'database constraint rejects malformed attribution'
);
select throws_ok(
  $$ update public.consultation_requests
     set utm_campaign = 'changed'
     where email = 'consented@example.test' $$,
  '23514',
  'Original consultation analytics attribution is immutable.',
  'stored consultation attribution is immutable'
);

select ok(
  (select prosecdef from pg_proc
   where oid = 'public.submit_public_consultation(text,text,text,text,date,text,text,text,boolean,text,text,text,text,text,text,text,boolean)'::regprocedure),
  'anonymous consultation RPC remains security definer'
);
select ok(
  not (select prosecdef from pg_proc
       where oid = 'public.submit_public_inquiry(text,text,text,text,text,text,text,boolean,text,uuid,uuid,text,text,text,text,text,text,text,text,boolean)'::regprocedure),
  'service-role inquiry RPC remains security invoker'
);

select results_eq(
  $$ select count(*)::integer
     from pg_proc
     where pronamespace = 'public'::regnamespace
       and proname = 'submit_public_consultation' $$,
  $$ values (1::integer) $$,
  'exactly one consultation RPC overload exists'
);
select results_eq(
  $$ select count(*)::integer
     from pg_proc
     where pronamespace = 'public'::regnamespace
       and proname = 'submit_public_inquiry' $$,
  $$ values (1::integer) $$,
  'exactly one inquiry RPC overload exists'
);

select * from finish();
rollback;
