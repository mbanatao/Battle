-- Reconcile permanent-user guard policy variants created by earlier production
-- hardening retries. The canonical model is one restrictive FOR ALL policy per
-- internal public RLS table, with auth.jwt() evaluated once per statement.

do $$
declare
  table_record record;
  permanent_user_expression constant text :=
    'coalesce((((select auth.jwt()) ->> ''is_anonymous'')::boolean), false) = false';
begin
  for table_record in
    select namespace_row.nspname as schema_name, table_row.relname as table_name
    from pg_class table_row
    join pg_namespace namespace_row on namespace_row.oid = table_row.relnamespace
    where namespace_row.nspname = 'public'
      and table_row.relkind in ('r', 'p')
      and table_row.relrowsecurity
      and table_row.relname <> 'site_content'
    order by table_row.relname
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

-- Recreate the storage guard as well so repeated deployments converge to one
-- canonical policy definition.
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
