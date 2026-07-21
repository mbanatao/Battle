-- Supabase projects may carry explicit default EXECUTE grants for API roles.
-- Reconcile the physical-folder RPCs explicitly instead of relying only on a
-- PUBLIC revocation.

revoke all on function public.can_operate_physical_folder(uuid)
  from public, anon, authenticated, service_role;

revoke all on function public.register_physical_folder(
  uuid, text, integer, text, text, text, text
) from public, anon, authenticated, service_role;

grant execute on function public.register_physical_folder(
  uuid, text, integer, text, text, text, text
) to authenticated;

revoke all on function public.record_physical_folder_movement(
  uuid, text, text, text, text, text, uuid, timestamptz, text
) from public, anon, authenticated, service_role;

grant execute on function public.record_physical_folder_movement(
  uuid, text, text, text, text, text, uuid, timestamptz, text
) to authenticated;
