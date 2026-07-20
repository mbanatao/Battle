-- EPIC-021: Calendar Integration Foundation

create type public.calendar_provider as enum ('microsoft_graph', 'google_calendar', 'mock');
create type public.calendar_sync_status as enum ('active', 'error', 'disconnected');

create table public.calendar_connections (
  id uuid primary key default gen_random_uuid(),
  firm_id uuid not null references public.firms(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  provider public.calendar_provider not null,
  provider_account_id text not null, -- e.g., the Microsoft email address
  sync_scope text not null default 'read_write',
  sync_status public.calendar_sync_status not null default 'active',
  last_synced_at timestamptz,
  error_message text,
  -- We store the encrypted vault reference here, NOT the raw token
  secret_vault_id uuid, -- Reference to Supabase Vault if used, or external KMS
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique(firm_id, user_id, provider)
);

-- Triggers
create trigger calendar_connections_set_updated_at before update on public.calendar_connections for each row execute function public.set_updated_at_and_version();

-- Audit
create trigger audit_calendar_connections after insert or update or delete on public.calendar_connections for each row execute function public.log_row_change();

-- RLS
alter table public.calendar_connections enable row level security;

-- Users can only see their own connections
create policy calendar_connections_select on public.calendar_connections for select to authenticated
using (user_id = auth.uid());

create policy calendar_connections_write on public.calendar_connections for all to authenticated
using (user_id = auth.uid())
with check (user_id = auth.uid());
