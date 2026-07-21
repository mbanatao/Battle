import { redirect } from 'next/navigation';
import type { Firm, FirmContext, FirmMembership } from '@/types/domain';
import { createClient } from '@/lib/supabase/server';

export async function requireFirmContext(): Promise<FirmContext> {
  const supabase = await createClient();
  const { data: authData, error: authError } = await supabase.auth.getUser();

  if (authError || !authData.user) {
    redirect('/login');
  }

  async function findActiveMembership() {
    return supabase
      .from('firm_memberships')
      .select('id, firm_id, user_id, role, workspace_profile, status, created_at')
      .eq('user_id', authData.user.id)
      .eq('status', 'active')
      .limit(1)
      .maybeSingle();
  }

  let membershipResult = await findActiveMembership();

  if (membershipResult.error) {
    throw new Error(`Unable to resolve firm membership: ${membershipResult.error.message}`);
  }

  if (!membershipResult.data) {
    const { error: claimError } = await supabase.rpc('claim_firm_invitation');

    if (claimError) {
      throw new Error(`Unable to claim office invitation: ${claimError.message}`);
    }

    membershipResult = await findActiveMembership();

    if (membershipResult.error) {
      throw new Error(`Unable to resolve claimed firm membership: ${membershipResult.error.message}`);
    }
  }

  if (!membershipResult.data) {
    redirect('/access-pending');
  }

  const membership = membershipResult.data as FirmMembership;
  const [firmResult, profileResult] = await Promise.all([
    supabase
      .from('firms')
      .select('id, name, slug, status')
      .eq('id', membership.firm_id)
      .single(),
    supabase
      .from('profiles')
      .select('id, display_name')
      .eq('id', authData.user.id)
      .maybeSingle(),
  ]);

  const { data: firmData, error: firmError } = firmResult;

  if (firmError || !firmData) {
    throw new Error(`Unable to resolve firm: ${firmError?.message ?? 'Firm not found'}`);
  }

  if (profileResult.error) {
    throw new Error(`Unable to resolve user profile: ${profileResult.error.message}`);
  }

  const metadataDisplayName = authData.user.user_metadata?.display_name;
  const fallbackDisplayName =
    typeof metadataDisplayName === 'string' && metadataDisplayName.trim().length > 0
      ? metadataDisplayName.trim()
      : null;

  return {
    userId: authData.user.id,
    userEmail: authData.user.email ?? null,
    profile: {
      id: authData.user.id,
      display_name: profileResult.data?.display_name?.trim() || fallbackDisplayName,
    },
    firm: firmData as Firm,
    membership,
  };
}
