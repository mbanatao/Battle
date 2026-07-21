-- Database hardening and performance reconciliation.
--
-- This migration intentionally preserves existing authorization predicates while:
--   1. locking helper-function search paths;
--   2. splitting FOR ALL write policies so they do not also execute for SELECT;
--   3. wrapping Auth helper calls in scalar subqueries so PostgreSQL can initialize
--      them once per statement instead of once per row; and
--   4. adding a covering index for every public-schema foreign key that does not
--      already have one.

-- Lock the search path of helper and trigger functions reported by the security
-- advisor. Every non-catalog dependency in these functions is schema-qualified.
alter function public.set_updated_at()
  set search_path = pg_catalog, public;

alter function public.set_updated_at_and_version()
  set search_path = pg_catalog, public;

alter function public.has_aal2()
  set search_path = pg_catalog, public;

alter function public.firm_id_from_document_path(text)
  set search_path = pg_catalog, public;

alter function public.matter_id_from_document_path(text)
  set search_path = pg_catalog, public;

-- A FOR ALL policy is also evaluated for SELECT. Where a table already has a
-- dedicated SELECT policy, split its ALL policy into INSERT, UPDATE, and DELETE
-- policies with the exact same predicates. This removes duplicate permissive
-- SELECT evaluation without broadening access.
do $$
declare
  policy_row record;
  role_list text;
  using_expression text;
  check_expression text;
  policy_mode text;
begin
  for policy_row in
    select p.oid,
           p.polname,
           p.polroles,
           p.polpermissive,
           p.polrelid,
           n.nspname as schema_name,
           c.relname as table_name
    from pg_policy p
    join pg_class c on c.oid = p.polrelid
    join pg_namespace n on n.oid = c.relnamespace
    where n.nspname = 'public'
      and p.polcmd = '*'
      and exists (
        select 1
        from pg_policy select_policy
        where select_policy.polrelid = p.polrelid
          and select_policy.polcmd = 'r'
      )
    order by n.nspname, c.relname, p.polname
  loop
    select string_agg(
             case
               when role_entry.role_oid = 0 then 'public'
               else quote_ident(role_record.rolname)
             end,
             ', ' order by role_entry.ordinality
           )
      into role_list
    from unnest(policy_row.polroles) with ordinality
      as role_entry(role_oid, ordinality)
    left join pg_roles role_record
      on role_record.oid = role_entry.role_oid;

    using_expression := coalesce(
      pg_get_expr(
        (select polqual from pg_policy where oid = policy_row.oid),
        policy_row.polrelid
      ),
      'true'
    );

    check_expression := coalesce(
      pg_get_expr(
        (select polwithcheck from pg_policy where oid = policy_row.oid),
        policy_row.polrelid
      ),
      using_expression,
      'true'
    );

    policy_mode := case
      when policy_row.polpermissive then 'permissive'
      else 'restrictive'
    end;

    execute format(
      'drop policy %I on %I.%I',
      policy_row.polname,
      policy_row.schema_name,
      policy_row.table_name
    );

    -- Fail closed if a previous partial/manual hardening attempt left any of the
    -- generated names behind.
    execute format(
      'drop policy if exists %I on %I.%I',
      policy_row.polname || '_insert',
      policy_row.schema_name,
      policy_row.table_name
    );
    execute format(
      'drop policy if exists %I on %I.%I',
      policy_row.polname || '_update',
      policy_row.schema_name,
      policy_row.table_name
    );
    execute format(
      'drop policy if exists %I on %I.%I',
      policy_row.polname || '_delete',
      policy_row.schema_name,
      policy_row.table_name
    );

    execute format(
      'create policy %I on %I.%I as %s for insert to %s with check (%s)',
      policy_row.polname || '_insert',
      policy_row.schema_name,
      policy_row.table_name,
      policy_mode,
      role_list,
      check_expression
    );

    execute format(
      'create policy %I on %I.%I as %s for update to %s using (%s) with check (%s)',
      policy_row.polname || '_update',
      policy_row.schema_name,
      policy_row.table_name,
      policy_mode,
      role_list,
      using_expression,
      check_expression
    );

    execute format(
      'create policy %I on %I.%I as %s for delete to %s using (%s)',
      policy_row.polname || '_delete',
      policy_row.schema_name,
      policy_row.table_name,
      policy_mode,
      role_list,
      using_expression
    );
  end loop;
end
$$;

-- Supabase/PostgreSQL can cache Auth helper calls as init plans when they are
-- wrapped in scalar subqueries. Rewrite only existing policy expressions; no
-- authorization predicate is otherwise changed.
do $$
declare
  policy_row record;
  optimized_using text;
  optimized_check text;
begin
  for policy_row in
    select p.polname,
           p.polcmd,
           n.nspname as schema_name,
           c.relname as table_name,
           pg_get_expr(p.polqual, p.polrelid) as using_expression,
           pg_get_expr(p.polwithcheck, p.polrelid) as check_expression
    from pg_policy p
    join pg_class c on c.oid = p.polrelid
    join pg_namespace n on n.oid = c.relnamespace
    where n.nspname in ('public', 'storage')
      and (
        position(
          'auth.uid()' in coalesce(pg_get_expr(p.polqual, p.polrelid), '')
        ) > 0
        or position(
          'auth.uid()' in coalesce(pg_get_expr(p.polwithcheck, p.polrelid), '')
        ) > 0
        or position(
          'auth.jwt()' in coalesce(pg_get_expr(p.polqual, p.polrelid), '')
        ) > 0
        or position(
          'auth.jwt()' in coalesce(pg_get_expr(p.polwithcheck, p.polrelid), '')
        ) > 0
      )
  loop
    optimized_using := replace(
      replace(policy_row.using_expression, 'auth.uid()', '(select auth.uid())'),
      'auth.jwt()',
      '(select auth.jwt())'
    );

    optimized_check := replace(
      replace(policy_row.check_expression, 'auth.uid()', '(select auth.uid())'),
      'auth.jwt()',
      '(select auth.jwt())'
    );

    if policy_row.polcmd = 'r' then
      execute format(
        'alter policy %I on %I.%I using (%s)',
        policy_row.polname,
        policy_row.schema_name,
        policy_row.table_name,
        optimized_using
      );
    elsif policy_row.polcmd = 'a' then
      execute format(
        'alter policy %I on %I.%I with check (%s)',
        policy_row.polname,
        policy_row.schema_name,
        policy_row.table_name,
        optimized_check
      );
    elsif policy_row.polcmd = 'w' then
      execute format(
        'alter policy %I on %I.%I using (%s) with check (%s)',
        policy_row.polname,
        policy_row.schema_name,
        policy_row.table_name,
        optimized_using,
        optimized_check
      );
    elsif policy_row.polcmd = 'd' then
      execute format(
        'alter policy %I on %I.%I using (%s)',
        policy_row.polname,
        policy_row.schema_name,
        policy_row.table_name,
        optimized_using
      );
    elsif policy_row.polcmd = '*' then
      execute format(
        'alter policy %I on %I.%I using (%s) with check (%s)',
        policy_row.polname,
        policy_row.schema_name,
        policy_row.table_name,
        coalesce(optimized_using, 'true'),
        coalesce(optimized_check, optimized_using, 'true')
      );
    end if;
  end loop;
end
$$;

-- PostgreSQL does not automatically index the referencing side of foreign keys.
-- Create one stable, deterministic covering index per unique FK column vector,
-- but only when no valid non-partial index already begins with those columns.
do $$
declare
  fk_row record;
  index_name text;
begin
  for fk_row in
    with foreign_keys as (
      select con.oid as constraint_oid,
             n.nspname as schema_name,
             c.relname as table_name,
             con.conrelid,
             con.conkey,
             (
               select string_agg(
                        quote_ident(attribute_record.attname),
                        ', ' order by key_column.ordinality
                      )
               from unnest(con.conkey) with ordinality
                 as key_column(attnum, ordinality)
               join pg_attribute attribute_record
                 on attribute_record.attrelid = c.oid
                and attribute_record.attnum = key_column.attnum
             ) as column_list
      from pg_constraint con
      join pg_class c on c.oid = con.conrelid
      join pg_namespace n on n.oid = c.relnamespace
      where con.contype = 'f'
        and n.nspname = 'public'
        and not exists (
          select 1
          from pg_index existing_index
          where existing_index.indrelid = con.conrelid
            and existing_index.indisvalid
            and existing_index.indisready
            and existing_index.indpred is null
            and (
              select array_agg(
                       index_column.attnum
                       order by index_column.ordinality
                     )
              from unnest(existing_index.indkey::smallint[]) with ordinality
                as index_column(attnum, ordinality)
              where index_column.ordinality <= cardinality(con.conkey)
            ) = con.conkey
        )
    )
    select distinct on (conrelid, conkey)
           schema_name,
           table_name,
           conrelid,
           conkey,
           conkey::text as conkey_text,
           column_list
    from foreign_keys
    order by conrelid, conkey, constraint_oid
  loop
    index_name := left('idx_fk_' || fk_row.table_name, 54)
      || '_'
      || substr(
           md5(
             fk_row.schema_name
             || '.'
             || fk_row.table_name
             || ':'
             || fk_row.conkey_text
           ),
           1,
           8
         );

    execute format(
      'create index if not exists %I on %I.%I (%s)',
      index_name,
      fk_row.schema_name,
      fk_row.table_name,
      fk_row.column_list
    );
  end loop;
end
$$;
