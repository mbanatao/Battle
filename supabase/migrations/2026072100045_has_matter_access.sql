create or replace function public.has_matter_access(p_matter_id uuid)
returns boolean
language sql
security definer
as $$
  select exists (
    select 1
    from public.matter_memberships
    where matter_id = p_matter_id
      and user_id = auth.uid()
  ) or exists (
    select 1
    from public.matters m
    join public.firm_memberships fm on fm.firm_id = m.firm_id
    where m.id = p_matter_id
      and fm.user_id = auth.uid()
      and fm.role in ('firm_admin', 'managing_partner')
  );
$$;

revoke all on function public.has_matter_access(uuid) from public;
grant execute on function public.has_matter_access(uuid) to authenticated;
