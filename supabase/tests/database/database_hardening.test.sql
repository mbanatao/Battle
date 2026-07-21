begin;

select plan(10);

select is(
  (
    select count(*)::integer
    from pg_proc function_row
    join pg_namespace namespace_row on namespace_row.oid = function_row.pronamespace
    where namespace_row.nspname = 'public'
      and function_row.prokind = 'f'
      and not exists (
        select 1
        from pg_depend dependency
        where dependency.classid = 'pg_proc'::regclass
          and dependency.objid = function_row.oid
          and dependency.deptype = 'e'
      )
      and not exists (
        select 1
        from unnest(coalesce(function_row.proconfig, array[]::text[])) setting
        where setting like 'search_path=%'
      )
  ),
  0,
  'Every application-owned public function pins its search path'
);

select is(
  (
    select count(*)::integer
    from pg_policies
    where schemaname = 'public'
      and permissive = 'PERMISSIVE'
      and cmd = 'ALL'
  ),
  0,
  'Permissive write policies do not overlap SELECT through FOR ALL'
);

select is(
  (
    select count(*)::integer
    from pg_policies
    where schemaname = 'public'
      and regexp_replace(
        coalesce(qual, '') || ' ' || coalesce(with_check, ''),
        '\(\s*SELECT\s+auth\.uid\(\)(\s+AS\s+uid)?\s*\)',
        '',
        'gi'
      ) ~ 'auth\.uid\(\)'
  ),
  0,
  'RLS policies cache auth.uid() through scalar subqueries'
);

select is(
  (
    select count(*)::integer
    from pg_policies
    where schemaname = 'public'
      and policyname = 'require_permanent_user'
  ),
  (
    select count(*)::integer
    from pg_class table_row
    join pg_namespace namespace_row on namespace_row.oid = table_row.relnamespace
    where namespace_row.nspname = 'public'
      and table_row.relkind in ('r', 'p')
      and table_row.relrowsecurity
      and table_row.relname <> 'site_content'
  ),
  'Every internal RLS table has one canonical permanent-user guard'
);

select is(
  (
    select count(*)::integer
    from pg_policies
    where schemaname = 'public'
      and policyname like 'require_permanent_user%'
      and (
        policyname <> 'require_permanent_user'
        or position('select auth.jwt()' in lower(coalesce(qual, ''))) = 0
        or position('select auth.jwt()' in lower(coalesce(with_check, ''))) = 0
      )
  ),
  0,
  'Permanent-user policies use only the canonical cached JWT guard'
);

select is(
  (
    select count(*)::integer
    from pg_policies
    where schemaname = 'storage'
      and tablename = 'objects'
      and policyname = 'require_permanent_user_for_matter_documents'
      and permissive = 'RESTRICTIVE'
      and cmd = 'ALL'
      and roles @> array['authenticated'::name]
      and position('matter-documents' in coalesce(qual, '')) > 0
      and position('select auth.jwt()' in lower(coalesce(qual, ''))) > 0
      and position('select auth.jwt()' in lower(coalesce(with_check, ''))) > 0
  ),
  1,
  'Private matter documents reject anonymous authenticated identities'
);

select is(
  (
    select count(*)::integer
    from pg_constraint constraint_row
    join pg_class table_row on table_row.oid = constraint_row.conrelid
    join pg_namespace namespace_row on namespace_row.oid = table_row.relnamespace
    where constraint_row.contype = 'f'
      and namespace_row.nspname = 'public'
      and not exists (
        select 1
        from pg_index index_row
        where index_row.indrelid = constraint_row.conrelid
          and index_row.indisvalid
          and index_row.indisready
          and index_row.indpred is null
          and index_row.indexprs is null
          and (index_row.indkey::smallint[])[0:cardinality(constraint_row.conkey)-1]
            = constraint_row.conkey
      )
  ),
  0,
  'Every public foreign key has a covering index'
);

select is(
  (
    select count(*)::integer
    from pg_policies
    where schemaname = 'public'
      and tablename = 'site_content'
      and policyname = 'site_content_public_published'
      and cmd = 'SELECT'
      and roles @> array['anon'::name, 'authenticated'::name]
  ),
  1,
  'Published site content remains intentionally public'
);

insert into public.firms (id, name, slug)
values ('00000000-0000-0000-0000-000000000090', 'Hardening Test Firm', 'hardening-test-firm');

insert into auth.users (id, email)
values ('10000000-0000-0000-0000-000000000090', 'hardening@test.com');

insert into public.firm_memberships (firm_id, user_id, role, status)
values (
  '00000000-0000-0000-0000-000000000090',
  '10000000-0000-0000-0000-000000000090',
  'managing_partner',
  'active'
);

select set_config(
  'request.jwt.claims',
  '{"sub":"10000000-0000-0000-0000-000000000090","is_anonymous":true}',
  true
);
select set_config('role', 'authenticated', true);

select results_eq(
  $$ select count(*)::integer from public.firms where id = '00000000-0000-0000-0000-000000000090' $$,
  $$ values (0::integer) $$,
  'An anonymous authenticated identity cannot access internal firm data'
);

select set_config(
  'request.jwt.claims',
  '{"sub":"10000000-0000-0000-0000-000000000090","is_anonymous":false}',
  true
);

select results_eq(
  $$ select count(*)::integer from public.firms where id = '00000000-0000-0000-0000-000000000090' $$,
  $$ values (1::integer) $$,
  'A permanent authenticated firm member retains access'
);

select * from finish();
rollback;
