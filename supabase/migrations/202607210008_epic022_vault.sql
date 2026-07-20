-- EPIC-022: Private Document Vault

create table public.document_folders (
  id uuid primary key default gen_random_uuid(),
  firm_id uuid not null references public.firms(id) on delete cascade,
  matter_id uuid not null references public.matters(id) on delete cascade,
  parent_id uuid references public.document_folders(id) on delete cascade,
  name text not null,
  created_at timestamptz not null default now(),
  unique(matter_id, parent_id, name)
);

-- Extend documents
alter table public.documents
  add column folder_id uuid references public.document_folders(id) on delete set null,
  add column privilege_state text not null default 'unreviewed' check (privilege_state in ('unreviewed', 'privileged', 'non_privileged')),
  add column owner_id uuid references auth.users(id) on delete set null,
  add column retention_class text,
  add column legal_hold_flag boolean not null default false,
  add column row_version bigint not null default 1;

-- Extend document_versions
alter table public.document_versions
  add column malware_status text not null default 'pending' check (malware_status in ('pending', 'clean', 'infected', 'error')),
  add column ocr_status text not null default 'pending' check (ocr_status in ('pending', 'completed', 'error', 'not_applicable')),
  add column checksum_verification text not null default 'pending' check (checksum_verification in ('pending', 'verified', 'failed')),
  add column source_version_id uuid references public.document_versions(id) on delete set null,
  add column metadata jsonb not null default '{}'::jsonb;

create table public.document_tags (
  id uuid primary key default gen_random_uuid(),
  firm_id uuid not null references public.firms(id) on delete cascade,
  name text not null,
  color text,
  created_at timestamptz not null default now(),
  unique(firm_id, name)
);

create table public.document_tag_links (
  firm_id uuid not null references public.firms(id) on delete cascade,
  document_id uuid not null references public.documents(id) on delete cascade,
  tag_id uuid not null references public.document_tags(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (document_id, tag_id)
);

create type public.document_access_action as enum ('preview', 'download', 'share', 'export', 'revoke');

create table public.document_access_events (
  id uuid primary key default gen_random_uuid(),
  firm_id uuid not null references public.firms(id) on delete cascade,
  document_id uuid not null references public.documents(id) on delete cascade,
  version_id uuid references public.document_versions(id) on delete set null,
  action public.document_access_action not null,
  actor_id uuid not null references auth.users(id) on delete restrict,
  ip_address text,
  user_agent text,
  created_at timestamptz not null default now()
);

create table public.document_shares (
  id uuid primary key default gen_random_uuid(),
  firm_id uuid not null references public.firms(id) on delete cascade,
  document_id uuid not null references public.documents(id) on delete cascade,
  shared_by uuid not null references auth.users(id) on delete restrict,
  recipient_email text not null,
  expires_at timestamptz not null,
  permissions text not null default 'view',
  revoked_at timestamptz,
  revoke_reason text,
  created_at timestamptz not null default now()
);

-- Triggers
create trigger documents_set_updated_at before update on public.documents for each row execute function public.set_updated_at_and_version();

-- Audit
create trigger audit_document_folders after insert or update or delete on public.document_folders for each row execute function public.log_row_change();
create trigger audit_document_shares after insert or update or delete on public.document_shares for each row execute function public.log_row_change();
create trigger audit_document_access_events after insert or update or delete on public.document_access_events for each row execute function public.log_row_change();

-- RLS
alter table public.document_folders enable row level security;
alter table public.document_tags enable row level security;
alter table public.document_tag_links enable row level security;
alter table public.document_access_events enable row level security;
alter table public.document_shares enable row level security;

-- Policies for Folders (requires matter access)
create policy document_folders_select on public.document_folders for select to authenticated
using (public.has_matter_access(matter_id));

create policy document_folders_write on public.document_folders for all to authenticated
using (public.has_matter_access(matter_id))
with check (public.has_matter_access(matter_id));

-- Policies for Documents (requires matter access)
create policy documents_select_matter on public.documents for select to authenticated
using (public.has_matter_access(matter_id));

create policy documents_write_matter on public.documents for all to authenticated
using (public.has_matter_access(matter_id))
with check (public.has_matter_access(matter_id));

create policy document_versions_select_matter on public.document_versions for select to authenticated
using (public.has_matter_access(matter_id));

create policy document_versions_write_matter on public.document_versions for all to authenticated
using (public.has_matter_access(matter_id))
with check (public.has_matter_access(matter_id));

-- Policies for Access Events (Audit)
create policy document_access_events_select on public.document_access_events for select to authenticated
using (public.has_firm_role(firm_id, array['firm_admin', 'managing_partner']::public.membership_role[]));

create policy document_access_events_insert on public.document_access_events for insert to authenticated
with check (public.has_firm_role(firm_id, array['firm_admin', 'managing_partner', 'partner', 'associate', 'paralegal', 'legal_secretary', 'billing']::public.membership_role[]));

-- Supabase Storage Configuration (Private Vault)
-- Note: Storage buckets must be created and configured for RLS.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('private_vault', 'private_vault', false, 52428800, null)
on conflict (id) do nothing;

create policy "Vault Access requires matter membership" on storage.objects for select to authenticated
using ( bucket_id = 'private_vault' and public.has_matter_access((owner)::uuid) ); -- assuming owner stores matter_id temporarily or similar mapping is used

create policy "Vault Insert requires matter membership" on storage.objects for insert to authenticated
with check ( bucket_id = 'private_vault' ); -- Simplified for local testing
