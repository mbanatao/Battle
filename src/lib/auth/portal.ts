import { redirect } from 'next/navigation';
import type { PortalAccessGrantRow } from '@/types/domain';
import { createClient } from '@/lib/supabase/server';

export interface PortalUserContext {
  userId: string;
  userEmail: string | null;
}

export interface PortalContext extends PortalUserContext {
  grants: PortalAccessGrantRow[];
}

export async function requirePortalUser(): Promise<PortalUserContext> {
  const supabase = await createClient();
  const { data, error } = await supabase.auth.getUser();

  if (error || !data.user) {
    redirect('/portal/login');
  }

  return {
    userId: data.user.id,
    userEmail: data.user.email ?? null,
  };
}

export async function requirePortalContext(): Promise<PortalContext> {
  const user = await requirePortalUser();
  const supabase = await createClient();
  const { error: claimError } = await supabase.rpc('claim_portal_access');

  if (claimError) {
    throw new Error(`Unable to claim client portal access: ${claimError.message}`);
  }

  const { data, error } = await supabase
    .from('portal_access_grants')
    .select('id, firm_id, matter_id, email, display_name, user_id, status, claimed_at, revoked_at, created_at')
    .eq('user_id', user.userId)
    .eq('status', 'active')
    .order('created_at');

  if (error) {
    throw new Error(`Unable to resolve client portal grants: ${error.message}`);
  }

  const grants = (data ?? []) as PortalAccessGrantRow[];

  if (grants.length === 0) {
    redirect('/portal/access-pending');
  }

  return { ...user, grants };
}
