begin;

select plan(8);

select results_eq(
  $$
    select count(*)::integer
    from pg_proc function_record
    join pg_namespace namespace_record
      on namespace_record.oid = function_record.pronamespace
    where namespace_record.nspname = 'public'
      and function_record.prokind = 'f'
      and not exists (
        select 1
        from pg_depend dependency
        where dependency.classid = 'pg_proc'::regclass
          and dependency.objid = function_record.oid
          and dependency.deptype = 'e'
      )
      and not exists (
        select 1
        from unnest(coalesce(function_record.proconfig, array[]::text[]))
          as setting(value)
        where setting.value like 'search_path=%'
      )
  $$,
  $$ values (0::integer) $$,
  'Every application-owned public function has a fixed search path'
);

select results_eq(
  $$
    select count(*)::integer
    from pg_policy all_policy
    where all_policy.polcmd = '*'
      and all_policy.polpermissive
      and exists (
        select 1
        from pg_policy select_policy
        where select_policy.polrelid = all_policy.polrelid
          and select_policy.polcmd = 'r'
          and select_policy.polpermissive
      )
  $$,
  $$ values (0::integer) $$,
  'Permissive write policies no longer overlap dedicated SELECT policies'
);

select results_eq(
  $$
    with policy_expressions as (
      select pg_get_expr(policy_record.polqual, policy_record.polrelid) as expression
      from pg_policy policy_record
      union all
      select pg_get_expr(policy_record.polwithcheck, policy_record.polrelid) as expression
      from pg_policy policy_record
    )
    select count(*)::integer
    from policy_expressions
    where position('auth.uid()' in coalesce(expression, '')) > 0
      and position('select auth.uid()' in lower(expression)) = 0
  $$,
  $$ values (0::integer) $$,
  'RLS Auth UID calls use statement-level initialization plans'
);

select results_eq(
  $$
    select count(*)::integer
    from pg_policies policy_record
    where policy_record.schemaname = 'public'
      and policy_record.policyname ~ '(_write|_manage|_access)_(insert|update|delete)$'
      and policy_record.roles <> array['authenticated']::name[]
  $$,
  $$ values (0::integer) $$,
  'Generated mutation policies remain restricted to authenticated users'
);

select results_eq(
  $$
    select count(*)::integer
    from pg_constraint constraint_record
    join pg_class table_record
      on table_record.oid = constraint_record.conrelid
    join pg_namespace namespace_record
      on namespace_record.oid = table_record.relnamespace
    where constraint_record.contype = 'f'
      and namespace_record.nspname = 'public'
      and not exists (
        select 1
        from pg_index index_record
        where index_record.indrelid = constraint_record.conrelid
          and index_record.indisvalid
          and index_record.indisready
          and index_record.indpred is null
          and (
            select array_agg(
                     index_column.attnum
                     order by index_column.ordinality
                   )
            from unnest(index_record.indkey::smallint[]) with ordinality
              as index_column(attnum, ordinality)
            where index_column.ordinality <= cardinality(constraint_record.conkey)
          ) = constraint_record.conkey
      )
  $$,
  $$ values (0::integer) $$,
  'Every public foreign key has a covering index'
);

select results_eq(
  $$
    select count(*)::integer
    from pg_class table_record
    join pg_namespace namespace_record
      on namespace_record.oid = table_record.relnamespace
    where namespace_record.nspname = 'public'
      and table_record.relkind in ('r', 'p')
      and table_record.relrowsecurity
      and table_record.relname <> 'site_content'
      and not exists (
        select 1
        from pg_policy policy_record
        where policy_record.polrelid = table_record.oid
          and policy_record.polname = 'require_permanent_user'
          and not policy_record.polpermissive
          and policy_record.polcmd = '*'
      )
  $$,
  $$ values (0::integer) $$,
  'Every internal public RLS table requires a permanent user'
);

select results_eq(
  $$
    select count(*)::integer
    from pg_policies policy_record
    where policy_record.schemaname = 'public'
      and policy_record.policyname = 'require_permanent_user'
      and (
        policy_record.permissive <> 'RESTRICTIVE'
        or policy_record.cmd <> 'ALL'
        or policy_record.roles <> array['authenticated']::name[]
        or position('select auth.jwt()' in lower(coalesce(policy_record.qual, ''))) = 0
        or position('is_anonymous' in coalesce(policy_record.qual, '')) = 0
        or position('select auth.jwt()' in lower(coalesce(policy_record.with_check, ''))) = 0
      )
  $$,
  $$ values (0::integer) $$,
  'Permanent-user guards are restrictive, optimized, and authenticated-only'
);

select results_eq(
  $$
    select count(*)::integer
    from pg_policies policy_record
    where policy_record.schemaname = 'storage'
      and policy_record.tablename = 'objects'
      and policy_record.policyname = 'require_permanent_user_for_matter_documents'
      and policy_record.permissive = 'RESTRICTIVE'
      and policy_record.cmd = 'ALL'
      and policy_record.roles = array['authenticated']::name[]
      and position('matter-documents' in coalesce(policy_record.qual, '')) > 0
      and position('select auth.jwt()' in lower(coalesce(policy_record.qual, ''))) > 0
      and position('is_anonymous' in coalesce(policy_record.qual, '')) > 0
  $$,
  $$ values (1::integer) $$,
  'Private matter documents reject anonymous authenticated identities'
);

select * from finish();
rollback;
