-- Preserve the permanent-user boundary for every internal workflow table.
--
-- Supabase anonymous sign-ins use the authenticated Postgres role, so table
-- policies that target `authenticated` must also reject JWTs marked
-- `is_anonymous = true`. This restrictive policy composes with the existing
-- permissive workflow policies without changing authorization for permanent
-- signed-in users.

-- Pin every application-owned public function that does not already declare a
-- search path. Extension-owned functions are excluded so extension upgrades
-- remain under the extension's control.
do $$
declare
  function_record record;
begin
  for function_record in
    select function_definition.oid::regprocedure::text as signature
    from pg_proc function_definition
    join pg_namespace namespace_definition
      on namespace_definition.oid = function_definition.pronamespace
    where namespace_definition.nspname = 'public'
      and function_definition.prokind = 'f'
      and not exists (
        select 1
        from pg_depend dependency
        where dependency.classid = 'pg_proc'::regclass
          and dependency.objid = function_definition.oid
          and dependency.deptype = 'e'
      )
      and not exists (
        select 1
        from unnest(coalesce(function_definition.proconfig, array[]::text[]))
          as setting(value)
        where setting.value like 'search_path=%'
      )
  loop
    execute format(
      'alter function %s set search_path = pg_catalog, public',
      function_record.signature
    );
  end loop;
end
$$;

-- Reconcile every internal public RLS table to one restrictive ALL-command
-- guard. Remove names created by an earlier command-splitting pass so SELECT is
-- protected as well as INSERT, UPDATE, and DELETE.
do $$
declare
  table_record record;
  permanent_user_expression constant text :=
    'coalesce((((select auth.jwt()) ->> ''is_anonymous'')::boolean), false) = false';
begin
  for table_record in
    select namespace_definition.nspname as schema_name,
           table_definition.relname as table_name
    from pg_class table_definition
    join pg_namespace namespace_definition
      on namespace_definition.oid = table_definition.relnamespace
    where namespace_definition.nspname = 'public'
      and table_definition.relkind in ('r', 'p')
      and table_definition.relrowsecurity
      and table_definition.relname <> 'site_content'
    order by table_definition.relname
  loop
    execute format(
      'drop policy if exists require_permanent_user on %I.%I',
      table_record.schema_name,
      table_record.table_name
    );
    execute format(
      'drop policy if exists require_permanent_user_insert on %I.%I',
      table_record.schema_name,
      table_record.table_name
    );
    execute format(
      'drop policy if exists require_permanent_user_update on %I.%I',
      table_record.schema_name,
      table_record.table_name
    );
    execute format(
      'drop policy if exists require_permanent_user_delete on %I.%I',
      table_record.schema_name,
      table_record.table_name
    );

    execute format(
      'create policy require_permanent_user on %I.%I as restrictive for all to authenticated using (%s) with check (%s)',
      table_record.schema_name,
      table_record.table_name,
      permanent_user_expression,
      permanent_user_expression
    );
  end loop;
end
$$;

-- Apply the same permanent-user boundary to the private legal-document bucket.
-- Other buckets retain their own explicit access models.
drop policy if exists require_permanent_user_for_matter_documents
  on storage.objects;

create policy require_permanent_user_for_matter_documents
  on storage.objects
  as restrictive
  for all
  to authenticated
  using (
    bucket_id <> 'matter-documents'
    or coalesce((((select auth.jwt()) ->> 'is_anonymous')::boolean), false) = false
  )
  with check (
    bucket_id <> 'matter-documents'
    or coalesce((((select auth.jwt()) ->> 'is_anonymous')::boolean), false) = false
  );
