begin;

select plan(5);

select results_eq(
  $$
    select count(*)::integer
    from pg_proc function_record
    join pg_namespace namespace_record
      on namespace_record.oid = function_record.pronamespace
    where namespace_record.nspname = 'public'
      and function_record.proname in (
        'set_updated_at',
        'set_updated_at_and_version',
        'has_aal2',
        'firm_id_from_document_path',
        'matter_id_from_document_path'
      )
      and not exists (
        select 1
        from unnest(coalesce(function_record.proconfig, array[]::text[]))
          as setting(value)
        where setting.value like 'search_path=%'
      )
  $$,
  $$ values (0::integer) $$,
  'Security-sensitive helper functions have fixed search paths'
);

select results_eq(
  $$
    select count(*)::integer
    from pg_policy all_policy
    where all_policy.polcmd = '*'
      and exists (
        select 1
        from pg_policy select_policy
        where select_policy.polrelid = all_policy.polrelid
          and select_policy.polcmd = 'r'
      )
  $$,
  $$ values (0::integer) $$,
  'Write policies no longer overlap dedicated SELECT policies'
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
      and lower(expression) !~ 'select[[:space:]]+auth\\.uid\\(\\)'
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

select * from finish();
rollback;
