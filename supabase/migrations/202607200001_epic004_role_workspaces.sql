-- EPIC-004 slice 1: server-controlled role-home presentation.
-- This value selects a workspace presentation only. Authorization continues to
-- depend on firm role, firm membership, matter access, classification and RLS.

create type public.workspace_profile as enum (
  'role_default',
  'executive_command_center',
  'dan_desk',
  'secretary_quick_desk'
);

alter table public.firm_memberships
  add column workspace_profile public.workspace_profile not null default 'role_default';

alter table public.firm_memberships
  add constraint firm_memberships_workspace_role_check
  check (
    workspace_profile = 'role_default'
    or (
      workspace_profile = 'executive_command_center'
      and role in ('firm_admin', 'managing_partner', 'partner')
    )
    or (workspace_profile = 'dan_desk' and role = 'associate')
    or (workspace_profile = 'secretary_quick_desk' and role = 'legal_secretary')
  );

comment on column public.firm_memberships.workspace_profile is
  'Presentation-only staff workspace. It must never be used in authorization or RLS predicates.';
