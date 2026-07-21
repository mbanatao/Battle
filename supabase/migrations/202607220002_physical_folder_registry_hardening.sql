-- Reconcile the physical-folder schema with the repository-wide database
-- hardening contract and make the optimistic-version column resolve explicitly
-- inside the table-returning movement RPC.

create index physical_folders_matter_firm_idx
  on public.physical_folders (matter_id, firm_id);

drop index if exists public.physical_folders_holder_user_idx;
create index physical_folders_holder_user_idx
  on public.physical_folders (current_holder_user_id);

drop index if exists public.physical_folder_movements_folder_idx;
create index physical_folder_movements_folder_idx
  on public.physical_folder_movements (
    folder_id,
    firm_id,
    created_at desc,
    id desc
  );

drop index if exists public.physical_folder_movements_from_holder_idx;
create index physical_folder_movements_from_holder_idx
  on public.physical_folder_movements (from_holder_user_id);

drop index if exists public.physical_folder_movements_to_holder_idx;
create index physical_folder_movements_to_holder_idx
  on public.physical_folder_movements (to_holder_user_id);

-- `row_version` is both a returned column name and a table column. This
-- function-local compile setting makes unqualified SQL names resolve to table
-- columns while preserving the public RPC response contract.
alter function public.record_physical_folder_movement(
  uuid, text, text, text, text, text, uuid, timestamptz, text
) set plpgsql.variable_conflict = 'use_column';
