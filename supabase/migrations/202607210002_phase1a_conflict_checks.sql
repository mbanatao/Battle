-- Phase 1A: Conflict Checks and Recommendation Workflow
-- Introduces conflict_checks, conflict_candidates, recommendations, and conflict_decisions tables.

create type public.conflict_check_status as enum ('pending', 'completed');
create type public.recommendation_status as enum ('draft', 'ready_for_review', 'returned', 'accepted', 'superseded');
create type public.conflict_disposition as enum ('clear', 'block', 'request_info');

create table public.conflict_checks (
  id uuid primary key default gen_random_uuid(),
  firm_id uuid not null references public.firms(id) on delete cascade,
  intake_id uuid not null references public.intakes(id) on delete cascade,
  requested_by uuid references auth.users(id) on delete set null,
  status public.conflict_check_status not null default 'pending',
  search_version integer not null default 1,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  row_version bigint not null default 1,
  unique(intake_id, firm_id)
);

create table public.conflict_candidates (
  id uuid primary key default gen_random_uuid(),
  firm_id uuid not null references public.firms(id) on delete cascade,
  check_id uuid not null references public.conflict_checks(id) on delete cascade,
  matched_contact_id uuid references public.contacts(id) on delete cascade,
  score numeric,
  match_reasons text,
  snapshot jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  row_version bigint not null default 1
);

create table public.recommendations (
  id uuid primary key default gen_random_uuid(),
  firm_id uuid not null references public.firms(id) on delete cascade,
  intake_id uuid not null references public.intakes(id) on delete cascade,
  author_id uuid not null references auth.users(id) on delete restrict,
  status public.recommendation_status not null default 'draft',
  content text not null,
  revision_history jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  row_version bigint not null default 1,
  unique(intake_id, firm_id) -- one active recommendation per intake for Phase 1A
);

create table public.conflict_decisions (
  id uuid primary key default gen_random_uuid(),
  firm_id uuid not null references public.firms(id) on delete cascade,
  intake_id uuid not null references public.intakes(id) on delete cascade,
  check_id uuid not null references public.conflict_checks(id) on delete cascade,
  disposition public.conflict_disposition not null,
  conditions text,
  lawyer_id uuid not null references auth.users(id) on delete restrict,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  row_version bigint not null default 1,
  unique(intake_id, firm_id) -- one final decision per intake
);

-- Triggers for updated_at and row_version
create trigger conflict_checks_set_updated_at before update on public.conflict_checks for each row execute function public.set_updated_at_and_version();
create trigger conflict_candidates_set_updated_at before update on public.conflict_candidates for each row execute function public.set_updated_at_and_version();
create trigger recommendations_set_updated_at before update on public.recommendations for each row execute function public.set_updated_at_and_version();
create trigger conflict_decisions_set_updated_at before update on public.conflict_decisions for each row execute function public.set_updated_at_and_version();

-- Audit triggers
create trigger audit_conflict_checks after insert or update or delete on public.conflict_checks for each row execute function public.log_row_change();
create trigger audit_conflict_candidates after insert or update or delete on public.conflict_candidates for each row execute function public.log_row_change();
create trigger audit_recommendations after insert or update or delete on public.recommendations for each row execute function public.log_row_change();
create trigger audit_conflict_decisions after insert or update or delete on public.conflict_decisions for each row execute function public.log_row_change();

-- RLS
alter table public.conflict_checks enable row level security;
alter table public.conflict_candidates enable row level security;
alter table public.recommendations enable row level security;
alter table public.conflict_decisions enable row level security;

-- Conflict Checks & Candidates RLS: Any authorized staff can view/search
create policy conflict_checks_select on public.conflict_checks for select to authenticated
using (public.has_firm_role(firm_id, array['firm_admin', 'managing_partner', 'partner', 'associate', 'paralegal', 'legal_secretary', 'billing']::public.membership_role[]));

create policy conflict_checks_write on public.conflict_checks for all to authenticated
using (public.has_firm_role(firm_id, array['firm_admin', 'managing_partner', 'partner', 'associate', 'paralegal', 'legal_secretary']::public.membership_role[]))
with check (public.has_firm_role(firm_id, array['firm_admin', 'managing_partner', 'partner', 'associate', 'paralegal', 'legal_secretary']::public.membership_role[]));

create policy conflict_candidates_select on public.conflict_candidates for select to authenticated
using (public.has_firm_role(firm_id, array['firm_admin', 'managing_partner', 'partner', 'associate', 'paralegal', 'legal_secretary', 'billing']::public.membership_role[]));

create policy conflict_candidates_write on public.conflict_candidates for all to authenticated
using (public.has_firm_role(firm_id, array['firm_admin', 'managing_partner', 'partner', 'associate', 'paralegal', 'legal_secretary']::public.membership_role[]))
with check (public.has_firm_role(firm_id, array['firm_admin', 'managing_partner', 'partner', 'associate', 'paralegal', 'legal_secretary']::public.membership_role[]));

-- Recommendations RLS: Any authorized staff can view, but only associate/partner/admin can write
create policy recommendations_select on public.recommendations for select to authenticated
using (public.has_firm_role(firm_id, array['firm_admin', 'managing_partner', 'partner', 'associate', 'paralegal', 'legal_secretary', 'billing']::public.membership_role[]));

create policy recommendations_write on public.recommendations for all to authenticated
using (public.has_firm_role(firm_id, array['firm_admin', 'managing_partner', 'partner', 'associate']::public.membership_role[]))
with check (public.has_firm_role(firm_id, array['firm_admin', 'managing_partner', 'partner', 'associate']::public.membership_role[]));

-- Conflict Decisions RLS: Any authorized staff can view, but only partner/admin can write
create policy conflict_decisions_select on public.conflict_decisions for select to authenticated
using (public.has_firm_role(firm_id, array['firm_admin', 'managing_partner', 'partner', 'associate', 'paralegal', 'legal_secretary', 'billing']::public.membership_role[]));

create policy conflict_decisions_write on public.conflict_decisions for all to authenticated
using (public.has_firm_role(firm_id, array['firm_admin', 'managing_partner', 'partner']::public.membership_role[]))
with check (public.has_firm_role(firm_id, array['firm_admin', 'managing_partner', 'partner']::public.membership_role[]));

-- Function to run the conflict check search (mock text search for Phase 1A)
create or replace function public.execute_conflict_search(
  p_firm_id uuid,
  p_intake_id uuid,
  p_actor_user_id uuid
)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_check_id uuid;
  party record;
begin
  -- Check if a check already exists
  select id into v_check_id from public.conflict_checks where intake_id = p_intake_id and firm_id = p_firm_id;
  if v_check_id is null then
    insert into public.conflict_checks (firm_id, intake_id, requested_by, status)
    values (p_firm_id, p_intake_id, p_actor_user_id, 'completed')
    returning id into v_check_id;
  else
    -- Update existing check
    update public.conflict_checks set status = 'completed', search_version = search_version + 1, updated_at = now()
    where id = v_check_id;
    -- Clear old candidates
    delete from public.conflict_candidates where check_id = v_check_id;
  end if;

  -- Perform simple matching against contacts (in a real system this uses tsvector or semantic search)
  for party in select c.display_name from public.intake_parties ip join public.contacts c on ip.contact_id = c.id where ip.intake_id = p_intake_id loop
    insert into public.conflict_candidates (firm_id, check_id, matched_contact_id, score, match_reasons)
    select p_firm_id, v_check_id, c.id, 0.8, 'Partial name match found in existing firm contacts'
    from public.contacts c
    where c.firm_id = p_firm_id and c.display_name ilike '%' || party.display_name || '%'
    limit 10;
  end loop;

  return v_check_id;
end;
$$;

revoke all on function public.execute_conflict_search(uuid, uuid, uuid) from public;
grant execute on function public.execute_conflict_search(uuid, uuid, uuid) to authenticated;
