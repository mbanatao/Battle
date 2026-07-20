-- EPIC-024: Evidence & Chain of Custody

create type public.evidence_integrity_state as enum ('verified', 'compromised', 'unverified', 'destroyed');

create table public.evidence_items (
  id uuid primary key default gen_random_uuid(),
  firm_id uuid not null references public.firms(id) on delete cascade,
  matter_id uuid not null references public.matters(id) on delete cascade,
  identifier text not null, -- e.g., Ex. A, Hash value, Bates number
  description text not null,
  source text not null,
  collector_id uuid references auth.users(id) on delete set null,
  acquired_at timestamptz not null,
  original_document_version_id uuid references public.document_versions(id) on delete restrict,
  integrity_state public.evidence_integrity_state not null default 'unverified',
  location text, -- physical location or digital vault reference
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique(matter_id, identifier)
);

create type public.custody_event_type as enum ('acquired', 'transferred', 'accessed', 'exported', 'destroyed', 'verified');

create table public.evidence_custody_events (
  id uuid primary key default gen_random_uuid(),
  firm_id uuid not null references public.firms(id) on delete cascade,
  evidence_id uuid not null references public.evidence_items(id) on delete cascade,
  event_type public.custody_event_type not null,
  actor_id uuid not null references auth.users(id) on delete restrict,
  transferred_to text, -- Could be external party name or internal user
  notes text,
  occurred_at timestamptz not null default now(),
  created_at timestamptz not null default now()
);

-- Triggers
create trigger evidence_items_set_updated_at before update on public.evidence_items for each row execute function public.set_updated_at_and_version();

-- Audit
create trigger audit_evidence_items after insert or update or delete on public.evidence_items for each row execute function public.log_row_change();
create trigger audit_evidence_custody_events after insert or update or delete on public.evidence_custody_events for each row execute function public.log_row_change();

-- RLS
alter table public.evidence_items enable row level security;
alter table public.evidence_custody_events enable row level security;

-- Policies for Evidence Items (requires matter access)
create policy evidence_items_select on public.evidence_items for select to authenticated
using (public.has_matter_access(matter_id));

create policy evidence_items_write on public.evidence_items for all to authenticated
using (public.has_matter_access(matter_id))
with check (public.has_matter_access(matter_id));

-- Policies for Custody Events
create policy evidence_custody_events_select on public.evidence_custody_events for select to authenticated
using (public.has_firm_role(firm_id, array['firm_admin', 'managing_partner', 'partner', 'associate', 'paralegal', 'legal_secretary', 'billing']::public.membership_role[]));

create policy evidence_custody_events_insert on public.evidence_custody_events for insert to authenticated
with check (public.has_firm_role(firm_id, array['firm_admin', 'managing_partner', 'partner', 'associate', 'paralegal', 'legal_secretary']::public.membership_role[]));
