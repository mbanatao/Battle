-- Cache the JWT lookup used by permanent-user RLS guards and extend the same
-- defense-in-depth rule to the private matter-document bucket.

-- Supabase's RLS planner optimization recognizes the scalar subquery when it
-- wraps auth.jwt() itself. Preserve the same denial semantics while evaluating
-- the JWT once per statement instead of once per row.
do $$
declare
  policy_record record;
  permanent_user_expression constant text :=
    'coalesce((((select auth.jwt()) ->> ''is_anonymous'')::boolean), false) = false';
begin
  for policy_record in
    select schemaname, tablename
    from pg_policies
    where schemaname = 'public'
      and policyname = 'require_permanent_user'
    order by tablename
  loop
    execute format(
      'alter policy require_permanent_user on %I.%I using (%s) with check (%s)',
      policy_record.schemaname,
      policy_record.tablename,
      permanent_user_expression,
      permanent_user_expression
    );
  end loop;
end
$$;

-- Anonymous authenticated identities must never access the private legal
-- document bucket. Other storage buckets are unaffected by this restrictive
-- policy, preserving their own explicit access models.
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
