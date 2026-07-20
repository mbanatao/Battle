-- EPIC-014: Matter Workspace
-- Introduces matter_roles, matter_team_events, matter_notes, matter_chronology_events

create table public.matter_roles (
  id uuid primary key default gen_random_uuid(),
  firm_id uuid not null references public.firms(id) on delete cascade,
  name text not null,
  is_counsel boolean not null default false,
  is_witness boolean not null default false,
  created_at timestamptz not null default now(),
  unique(firm_id, name)
);

create table public.matter_team_events (
  id uuid primary key default gen_random_uuid(),
  firm_id uuid not null references public.firms(id) on delete cascade,
  matter_id uuid not null references public.matters(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  action text not null check(action in ('added', 'removed', 'access_changed')),
  details text,
  actor_id uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now()
);

create type public.matter_note_visibility as enum ('internal', 'portal');

create table public.matter_notes (
  id uuid primary key default gen_random_uuid(),
  firm_id uuid not null references public.firms(id) on delete cascade,
  matter_id uuid not null references public.matters(id) on delete cascade,
  type text not null default 'general',
  visibility public.matter_note_visibility not null default 'internal',
  classification text,
  author_id uuid not null references auth.users(id) on delete restrict,
  content text not null,
  revision_history jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  row_version bigint not null default 1
);

create table public.matter_chronology_events (
  id uuid primary key default gen_random_uuid(),
  firm_id uuid not null references public.firms(id) on delete cascade,
  matter_id uuid not null references public.matters(id) on delete cascade,
  occurred_at timestamptz not null,
  title text not null,
  facts text not null,
  source_references text,
  significance text,
  author_id uuid not null references auth.users(id) on delete restrict,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  row_version bigint not null default 1
);

-- Triggers
create trigger matter_notes_set_updated_at before update on public.matter_notes for each row execute function public.set_updated_at_and_version();
create trigger matter_chronology_events_set_updated_at before update on public.matter_chronology_events for each row execute function public.set_updated_at_and_version();

-- Audit triggers
create trigger audit_matter_team_events after insert or update or delete on public.matter_team_events for each row execute function public.log_row_change();
create trigger audit_matter_notes after insert or update or delete on public.matter_notes for each row execute function public.log_row_change();
create trigger audit_matter_chronology_events after insert or update or delete on public.matter_chronology_events for each row execute function public.log_row_change();

-- RLS
alter table public.matter_roles enable row level security;
alter table public.matter_team_events enable row level security;
alter table public.matter_notes enable row level security;
alter table public.matter_chronology_events enable row level security;

-- Matter Roles (Firm wide)
create policy matter_roles_select on public.matter_roles for select to authenticated
using (public.has_firm_role(firm_id, array['firm_admin', 'managing_partner', 'partner', 'associate', 'paralegal', 'legal_secretary', 'billing']::public.membership_role[]));

create policy matter_roles_write on public.matter_roles for all to authenticated
using (public.has_firm_role(firm_id, array['firm_admin']::public.membership_role[]))
with check (public.has_firm_role(firm_id, array['firm_admin']::public.membership_role[]));

-- Matter Access (Requires matter_memberships via has_matter_access)
create policy matter_team_events_select on public.matter_team_events for select to authenticated
using (public.has_matter_access(matter_id));

create policy matter_team_events_write on public.matter_team_events for all to authenticated
using (public.has_matter_access(matter_id))
with check (public.has_matter_access(matter_id));

create policy matter_notes_select on public.matter_notes for select to authenticated
using (public.has_matter_access(matter_id));

create policy matter_notes_write on public.matter_notes for all to authenticated
using (public.has_matter_access(matter_id))
with check (public.has_matter_access(matter_id));

create policy matter_chronology_events_select on public.matter_chronology_events for select to authenticated
using (public.has_matter_access(matter_id));

create policy matter_chronology_events_write on public.matter_chronology_events for all to authenticated
using (public.has_matter_access(matter_id))
with check (public.has_matter_access(matter_id));
