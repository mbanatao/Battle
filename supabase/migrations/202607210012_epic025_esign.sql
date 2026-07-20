-- EPIC-025: E-Signature Integration

create type public.esign_provider as enum ('docusign', 'mock');
create type public.signature_status as enum ('draft', 'sent', 'delivered', 'completed', 'declined', 'voided');

create table public.signature_requests (
  id uuid primary key default gen_random_uuid(),
  firm_id uuid not null references public.firms(id) on delete cascade,
  matter_id uuid not null references public.matters(id) on delete cascade,
  document_version_id uuid not null references public.document_versions(id) on delete restrict,
  provider public.esign_provider not null default 'docusign',
  provider_envelope_id text,
  status public.signature_status not null default 'draft',
  signers jsonb not null default '[]'::jsonb, -- Array of { name, email, role, status }
  final_executed_version_id uuid references public.document_versions(id) on delete set null,
  requested_by uuid not null references auth.users(id) on delete restrict,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Triggers
create trigger signature_requests_set_updated_at before update on public.signature_requests for each row execute function public.set_updated_at_and_version();

-- Audit
create trigger audit_signature_requests after insert or update or delete on public.signature_requests for each row execute function public.log_row_change();

-- RLS
alter table public.signature_requests enable row level security;

create policy signature_requests_select on public.signature_requests for select to authenticated
using (public.has_matter_access(matter_id));

create policy signature_requests_write on public.signature_requests for all to authenticated
using (public.has_matter_access(matter_id))
with check (public.has_matter_access(matter_id));
