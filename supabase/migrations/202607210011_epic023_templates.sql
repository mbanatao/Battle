-- EPIC-023: Document Review, Templates, and Generation

create table public.document_templates (
  id uuid primary key default gen_random_uuid(),
  firm_id uuid not null references public.firms(id) on delete cascade,
  title text not null,
  description text,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique(firm_id, title)
);

create table public.document_template_versions (
  id uuid primary key default gen_random_uuid(),
  firm_id uuid not null references public.firms(id) on delete cascade,
  template_id uuid not null references public.document_templates(id) on delete cascade,
  version_number integer not null check (version_number > 0),
  storage_path text not null, -- The .docx or HTML template file
  variables jsonb not null default '[]'::jsonb, -- Array of variable definitions (name, type, required)
  is_approved boolean not null default false,
  approver_id uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  unique(template_id, version_number)
);

create type public.generation_job_status as enum ('pending', 'processing', 'completed', 'failed');

create table public.document_generation_jobs (
  id uuid primary key default gen_random_uuid(),
  firm_id uuid not null references public.firms(id) on delete cascade,
  matter_id uuid not null references public.matters(id) on delete cascade,
  template_version_id uuid not null references public.document_template_versions(id) on delete restrict,
  input_snapshot jsonb not null, -- The actual data provided to the variables
  status public.generation_job_status not null default 'pending',
  result_document_id uuid references public.documents(id) on delete set null,
  error_message text,
  requested_by uuid not null references auth.users(id) on delete restrict,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Triggers
create trigger document_templates_set_updated_at before update on public.document_templates for each row execute function public.set_updated_at_and_version();
create trigger document_generation_jobs_set_updated_at before update on public.document_generation_jobs for each row execute function public.set_updated_at_and_version();

-- Audit
create trigger audit_document_templates after insert or update or delete on public.document_templates for each row execute function public.log_row_change();
create trigger audit_document_template_versions after insert or update or delete on public.document_template_versions for each row execute function public.log_row_change();
create trigger audit_document_generation_jobs after insert or update or delete on public.document_generation_jobs for each row execute function public.log_row_change();

-- RLS
alter table public.document_templates enable row level security;
alter table public.document_template_versions enable row level security;
alter table public.document_generation_jobs enable row level security;

create policy templates_select on public.document_templates for select to authenticated
using (public.has_firm_role(firm_id, array['firm_admin', 'managing_partner', 'partner', 'associate', 'paralegal', 'legal_secretary']::public.membership_role[]));

create policy templates_write on public.document_templates for all to authenticated
using (public.has_firm_role(firm_id, array['firm_admin', 'managing_partner']::public.membership_role[]))
with check (public.has_firm_role(firm_id, array['firm_admin', 'managing_partner']::public.membership_role[]));

create policy template_versions_select on public.document_template_versions for select to authenticated
using (public.has_firm_role(firm_id, array['firm_admin', 'managing_partner', 'partner', 'associate', 'paralegal', 'legal_secretary']::public.membership_role[]));

create policy template_versions_write on public.document_template_versions for all to authenticated
using (public.has_firm_role(firm_id, array['firm_admin', 'managing_partner']::public.membership_role[]))
with check (public.has_firm_role(firm_id, array['firm_admin', 'managing_partner']::public.membership_role[]));

create policy generation_jobs_select on public.document_generation_jobs for select to authenticated
using (public.has_matter_access(matter_id));

create policy generation_jobs_write on public.document_generation_jobs for all to authenticated
using (public.has_matter_access(matter_id))
with check (public.has_matter_access(matter_id));
