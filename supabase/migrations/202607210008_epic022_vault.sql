-- EPIC-022: Private Document Vault
-- Adds foldering, tags, immutable access events, and controlled sharing while
-- preserving the existing matter-documents storage path and its RLS policies.

create table public.document_folders (
  id uuid primary key default gen_random_uuid(),
  firm_id uuid not null references public.firms(id) on delete cascade,
  matter_id uuid not null,
  parent_id uuid,
  name text not null check (char_length(name) between 1 and 255),
  created_at timestamptz not null default now(),
  unique (id, firm_id, matter_id),
  foreign key (matter_id, firm_id) references public.matters(id, firm_id) on delete cascade,
  foreign key (parent_id, firm_id, matter_id)
    references public.document_folders(id, firm_id, matter_id)
    on delete cascade
);

create unique index document_folders_root_name_idx
  on public.document_folders (firm_id, matter_id, name)
  where parent_id is null;

create unique index document_folders_child_name_idx
  on public.document_folders (firm_id, matter_id, parent_id, name)
  where parent_id is not null;

alter table public.documents
  add column if not exists folder_id uuid,
  add column if not exists privilege_state text not null default 'unreviewed'
    check (privilege_state in ('unreviewed', 'privileged', 'non_privileged')),
  add column if not exists owner_id uuid references auth.users(id) on delete set null,
  add column if not exists retention_class text,
  add column if not exists legal_hold_flag boolean not null default false,
  add column if not exists row_version bigint not null default 1;

alter table public.documents
  add constraint documents_folder_same_matter_fk
  foreign key (folder_id, firm_id, matter_id)
  references public.document_folders(id, firm_id, matter_id)
  on delete restrict;

alter table public.document_versions
  add column if not exists malware_status text not null default 'pending'
    check (malware_status in ('pending', 'clean', 'infected', 'error')),
  add column if not exists ocr_status text not null default 'pending'
    check (ocr_status in ('pending', 'completed', 'error', 'not_applicable')),
  add column if not exists checksum_verification text not null default 'pending'
    check (checksum_verification in ('pending', 'verified', 'failed')),
  add column if not exists source_version_id uuid,
  add column if not exists metadata jsonb not null default '{}'::jsonb;

alter table public.document_versions
  add constraint document_versions_id_firm_unique unique (id, firm_id),
  add constraint document_versions_source_same_firm_fk
    foreign key (source_version_id, firm_id)
    references public.document_versions(id, firm_id)
    on delete restrict;

create table public.document_tags (
  id uuid primary key default gen_random_uuid(),
  firm_id uuid not null references public.firms(id) on delete cascade,
  name text not null check (char_length(name) between 1 and 80),
  color text,
  created_at timestamptz not null default now(),
  unique (firm_id, name),
  unique (id, firm_id)
);

create table public.document_tag_links (
  firm_id uuid not null references public.firms(id) on delete cascade,
  document_id uuid not null,
  tag_id uuid not null,
  created_at timestamptz not null default now(),
  primary key (document_id, tag_id),
  foreign key (document_id, firm_id) references public.documents(id, firm_id) on delete cascade,
  foreign key (tag_id, firm_id) references public.document_tags(id, firm_id) on delete cascade
);

create type public.document_access_action as enum (
  'preview',
  'download',
  'share',
  'export',
  'revoke'
);

create table public.document_access_events (
  id uuid primary key default gen_random_uuid(),
  firm_id uuid not null references public.firms(id) on delete cascade,
  document_id uuid not null,
  version_id uuid,
  action public.document_access_action not null,
  actor_id uuid not null references auth.users(id) on delete restrict,
  ip_address text,
  user_agent text,
  created_at timestamptz not null default now(),
  foreign key (document_id, firm_id) references public.documents(id, firm_id) on delete cascade,
  foreign key (version_id, firm_id) references public.document_versions(id, firm_id) on delete restrict
);

create table public.document_shares (
  id uuid primary key default gen_random_uuid(),
  firm_id uuid not null references public.firms(id) on delete cascade,
  document_id uuid not null,
  shared_by uuid not null references auth.users(id) on delete restrict,
  recipient_email text not null check (char_length(recipient_email) <= 254),
  expires_at timestamptz not null,
  permissions text not null default 'view' check (permissions in ('view', 'download')),
  revoked_at timestamptz,
  revoke_reason text,
  created_at timestamptz not null default now(),
  foreign key (document_id, firm_id) references public.documents(id, firm_id) on delete cascade,
  check (expires_at > created_at)
);

drop trigger if exists documents_set_updated_at on public.documents;
create trigger documents_set_updated_at
before update on public.documents
for each row execute function public.set_updated_at_and_version();

create trigger audit_document_folders
after insert or update or delete on public.document_folders
for each row execute function public.log_row_change();

create trigger audit_document_tags
after insert or update or delete on public.document_tags
for each row execute function public.log_row_change();

create trigger audit_document_shares
after insert or update or delete on public.document_shares
for each row execute function public.log_row_change();

create trigger audit_document_access_events
after insert or delete on public.document_access_events
for each row execute function public.log_row_change();

alter table public.document_folders enable row level security;
alter table public.document_tags enable row level security;
alter table public.document_tag_links enable row level security;
alter table public.document_access_events enable row level security;
alter table public.document_shares enable row level security;

create policy document_folders_select on public.document_folders
for select to authenticated
using (public.can_access_matter(matter_id));

create policy document_folders_write on public.document_folders
for all to authenticated
using (public.can_contribute_matter(matter_id))
with check (public.can_contribute_matter(matter_id));

create policy document_tags_select on public.document_tags
for select to authenticated
using (
  public.has_firm_role(
    firm_id,
    array['firm_admin','managing_partner','partner','associate','paralegal','legal_secretary','billing']::public.membership_role[]
  )
);

create policy document_tags_write on public.document_tags
for all to authenticated
using (
  public.has_firm_role(
    firm_id,
    array['firm_admin','managing_partner','partner','associate','paralegal','legal_secretary']::public.membership_role[]
  )
)
with check (
  public.has_firm_role(
    firm_id,
    array['firm_admin','managing_partner','partner','associate','paralegal','legal_secretary']::public.membership_role[]
  )
);

create policy document_tag_links_select on public.document_tag_links
for select to authenticated
using (
  exists (
    select 1 from public.documents d
    where d.id = document_tag_links.document_id
      and d.firm_id = document_tag_links.firm_id
      and public.can_access_matter(d.matter_id)
  )
);

create policy document_tag_links_write on public.document_tag_links
for all to authenticated
using (
  exists (
    select 1 from public.documents d
    where d.id = document_tag_links.document_id
      and d.firm_id = document_tag_links.firm_id
      and public.can_contribute_matter(d.matter_id)
  )
)
with check (
  exists (
    select 1 from public.documents d
    where d.id = document_tag_links.document_id
      and d.firm_id = document_tag_links.firm_id
      and public.can_contribute_matter(d.matter_id)
  )
);

create policy document_access_events_select on public.document_access_events
for select to authenticated
using (
  public.has_firm_role(
    firm_id,
    array['firm_admin','managing_partner']::public.membership_role[]
  )
);

create policy document_access_events_insert on public.document_access_events
for insert to authenticated
with check (
  actor_id = auth.uid()
  and exists (
    select 1 from public.documents d
    where d.id = document_access_events.document_id
      and d.firm_id = document_access_events.firm_id
      and public.can_access_matter(d.matter_id)
  )
);

create policy document_shares_select on public.document_shares
for select to authenticated
using (
  exists (
    select 1 from public.documents d
    where d.id = document_shares.document_id
      and d.firm_id = document_shares.firm_id
      and public.can_manage_matter(d.matter_id)
  )
);

create policy document_shares_write on public.document_shares
for all to authenticated
using (
  exists (
    select 1 from public.documents d
    where d.id = document_shares.document_id
      and d.firm_id = document_shares.firm_id
      and public.can_manage_matter(d.matter_id)
  )
)
with check (
  shared_by = auth.uid()
  and exists (
    select 1 from public.documents d
    where d.id = document_shares.document_id
      and d.firm_id = document_shares.firm_id
      and public.can_manage_matter(d.matter_id)
  )
);

grant select, insert, update, delete on public.document_folders to authenticated;
grant select, insert, update, delete on public.document_tags to authenticated;
grant select, insert, update, delete on public.document_tag_links to authenticated;
grant select, insert on public.document_access_events to authenticated;
grant select, insert, update, delete on public.document_shares to authenticated;
