-- Database hardening and performance reconciliation.
--
-- Goals:
-- 1. Pin application-owned function search paths.
-- 2. Cache auth.uid() lookups used directly by RLS policies.
-- 3. Split permissive FOR ALL write policies so they no longer overlap SELECT.
-- 4. Reject anonymous authenticated users from internal workflow tables.
-- 5. Add covering indexes for every public-schema foreign key that lacks one.

-- Pin the search path for every non-extension public function. Keeping pg_catalog
-- first prevents object-shadowing while public preserves existing unqualified
-- references in application functions.
do $$
declare
  function_record record;
begin
  for function_record in
    select p.oid::regprocedure::text as signature
    from pg_proc p
    join pg_namespace n on n.oid = p.pronamespace
    where n.nspname = 'public'
      and p.prokind = 'f'
      and not exists (
        select 1
        from pg_depend dependency
        where dependency.classid = 'pg_proc'::regclass
          and dependency.objid = p.oid
          and dependency.deptype = 'e'
      )
      and not exists (
        select 1
        from unnest(coalesce(p.proconfig, array[]::text[])) setting
        where setting like 'search_path=%'
      )
  loop
    execute format(
      'alter function %s set search_path = pg_catalog, public',
      function_record.signature
    );
  end loop;
end
$$;

-- Cache auth.uid() once per statement in the policies called out by the
-- Supabase RLS init-plan advisor.
alter policy calendar_connections_select
  on public.calendar_connections
  using (user_id = (select auth.uid()));

alter policy calendar_connections_write
  on public.calendar_connections
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));

alter policy profiles_select_self
  on public.profiles
  using (id = (select auth.uid()));

alter policy profiles_update_self
  on public.profiles
  using (id = (select auth.uid()))
  with check (id = (select auth.uid()));

alter policy memberships_select_self_or_admin
  on public.firm_memberships
  using (
    user_id = (select auth.uid())
    or public.has_firm_role(
      firm_id,
      array['firm_admin', 'managing_partner']::public.membership_role[]
    )
  );

alter policy document_access_events_insert
  on public.document_access_events
  with check (
    actor_id = (select auth.uid())
    and exists (
      select 1
      from public.documents document_record
      where document_record.id = document_access_events.document_id
        and document_record.firm_id = document_access_events.firm_id
        and public.can_access_matter(document_record.matter_id)
    )
  );

alter policy document_shares_write
  on public.document_shares
  using (
    exists (
      select 1
      from public.documents document_record
      where document_record.id = document_shares.document_id
        and document_record.firm_id = document_shares.firm_id
        and public.can_manage_matter(document_record.matter_id)
    )
  )
  with check (
    shared_by = (select auth.uid())
    and exists (
      select 1
      from public.documents document_record
      where document_record.id = document_shares.document_id
        and document_record.firm_id = document_shares.firm_id
        and public.can_manage_matter(document_record.matter_id)
    )
  );

-- A permissive FOR ALL policy participates in SELECT and therefore overlaps a
-- table's dedicated SELECT policy. Preserve the same authorization expressions
-- while splitting each write policy into command-specific policies.
do $$
declare
  policy_record record;
  role_list text;
  base_name text;
  insert_name text;
  update_name text;
  delete_name text;
  insert_check text;
  update_using text;
  update_check text;
  delete_using text;
begin
  for policy_record in
    select schemaname, tablename, policyname, permissive, roles, qual, with_check
    from pg_policies
    where schemaname = 'public'
      and cmd = 'ALL'
      and permissive = 'PERMISSIVE'
    order by tablename, policyname
  loop
    select string_agg(quote_ident(role_name::text), ', ' order by role_name::text)
      into role_list
    from unnest(policy_record.roles) role_name;

    base_name := case
      when length(policy_record.policyname) <= 48 then policy_record.policyname
      else left(policy_record.policyname, 39) || '_' || substr(md5(policy_record.policyname), 1, 8)
    end;
    insert_name := base_name || '_insert';
    update_name := base_name || '_update';
    delete_name := base_name || '_delete';

    insert_check := coalesce(policy_record.with_check, policy_record.qual, 'true');
    update_using := coalesce(policy_record.qual, 'true');
    update_check := coalesce(policy_record.with_check, policy_record.qual, 'true');
    delete_using := coalesce(policy_record.qual, 'true');

    execute format(
      'drop policy %I on %I.%I',
      policy_record.policyname,
      policy_record.schemaname,
      policy_record.tablename
    );

    execute format(
      'create policy %I on %I.%I as permissive for insert to %s with check (%s)',
      insert_name,
      policy_record.schemaname,
      policy_record.tablename,
      role_list,
      insert_check
    );

    execute format(
      'create policy %I on %I.%I as permissive for update to %s using (%s) with check (%s)',
      update_name,
      policy_record.schemaname,
      policy_record.tablename,
      role_list,
      update_using,
      update_check
    );

    execute format(
      'create policy %I on %I.%I as permissive for delete to %s using (%s)',
      delete_name,
      policy_record.schemaname,
      policy_record.tablename,
      role_list,
      delete_using
    );
  end loop;
end
$$;

-- Anonymous sign-ins assume the authenticated Postgres role. Add one
-- restrictive guard to every internal public-schema RLS table so only permanent
-- users can reach the permissive workflow policies. site_content is excluded
-- because published content is intentionally readable before sign-in.
do $$
declare
  table_record record;
begin
  for table_record in
    select n.nspname as schema_name, c.relname as table_name
    from pg_class c
    join pg_namespace n on n.oid = c.relnamespace
    where n.nspname = 'public'
      and c.relkind in ('r', 'p')
      and c.relrowsecurity
      and c.relname <> 'site_content'
    order by c.relname
  loop
    execute format(
      'drop policy if exists require_permanent_user on %I.%I',
      table_record.schema_name,
      table_record.table_name
    );

    execute format(
      'create policy require_permanent_user on %I.%I as restrictive for all to authenticated using (coalesce((select (auth.jwt() ->> ''is_anonymous'')::boolean), false) = false) with check (coalesce((select (auth.jwt() ->> ''is_anonymous'')::boolean), false) = false)',
      table_record.schema_name,
      table_record.table_name
    );
  end loop;
end
$$;

-- Add a covering btree index for each foreign key whose columns are not already
-- the leading columns of a valid, non-partial index. Re-check inside the loop so
-- duplicate foreign-key column sets share a single generated index.
do $$
declare
  constraint_record record;
  column_list text;
  generated_index_name text;
begin
  for constraint_record in
    select
      constraint_row.oid as constraint_oid,
      namespace_row.nspname as schema_name,
      table_row.relname as table_name,
      constraint_row.conname as constraint_name,
      constraint_row.conrelid as table_oid,
      constraint_row.conkey as key_columns
    from pg_constraint constraint_row
    join pg_class table_row on table_row.oid = constraint_row.conrelid
    join pg_namespace namespace_row on namespace_row.oid = table_row.relnamespace
    where constraint_row.contype = 'f'
      and namespace_row.nspname = 'public'
    order by table_row.relname, constraint_row.conname
  loop
    if not exists (
      select 1
      from pg_index index_row
      where index_row.indrelid = constraint_record.table_oid
        and index_row.indisvalid
        and index_row.indisready
        and index_row.indpred is null
        and index_row.indexprs is null
        and (index_row.indkey::smallint[])[0:cardinality(constraint_record.key_columns)-1]
          = constraint_record.key_columns
    ) then
      select string_agg(quote_ident(attribute_row.attname), ', ' order by key_column.ordinality)
        into column_list
      from unnest(constraint_record.key_columns) with ordinality key_column(attnum, ordinality)
      join pg_attribute attribute_row
        on attribute_row.attrelid = constraint_record.table_oid
       and attribute_row.attnum = key_column.attnum;

      generated_index_name :=
        left('fk_' || constraint_record.table_name, 43)
        || '_'
        || substr(
          md5(
            constraint_record.schema_name
            || '.'
            || constraint_record.table_name
            || '.'
            || constraint_record.constraint_name
          ),
          1,
          10
        )
        || '_idx';

      execute format(
        'create index if not exists %I on %I.%I (%s)',
        generated_index_name,
        constraint_record.schema_name,
        constraint_record.table_name,
        column_list
      );
    end if;
  end loop;
end
$$;
