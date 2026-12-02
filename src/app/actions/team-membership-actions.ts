'use server';

import { revalidatePath } from 'next/cache';
import { z } from 'zod';
import { requireFirmContext } from '@/lib/auth/current-firm';
import { getSupabaseAdminClient } from '@/lib/supabase/admin';
import { officeSchema } from '@/lib/supabase/config';
import { createClient } from '@/lib/supabase/server';

const MembershipStatusActionSchema = z.object({
  membershipId: z.string().uuid(),
  action: z.enum(['disable', 'restore']),
  reason: z.string().trim().min(5).max(500),
});

type MembershipStatusResult = {
  membership_id: string;
  target_user_id: string;
  previous_status: 'active' | 'invited' | 'disabled';
  current_status: 'active' | 'invited' | 'disabled';
};

export async function changeTeamMembershipStatus(rawData: {
  membershipId: string;
  action: 'disable' | 'restore';
  reason: string;
}) {
  try {
    const data = MembershipStatusActionSchema.parse(rawData);
    const context = await requireFirmContext();

    if (!['firm_admin', 'managing_partner'].includes(context.membership.role)) {
      return { ok: false as const, message: 'Firm administration access is required.' };
    }

    const supabase = await createClient();
    const nextStatus = data.action === 'disable' ? 'disabled' : 'active';

    if (data.action === 'restore' && officeSchema === 'public') {
      const target = await supabase
        .from('firm_memberships')
        .select('user_id')
        .eq('id', data.membershipId)
        .eq('firm_id', context.firm.id)
        .maybeSingle();

      if (target.error || !target.data) {
        return { ok: false as const, message: 'The office membership could not be found.' };
      }

      const unban = await getSupabaseAdminClient().auth.admin.updateUserById(target.data.user_id, {
        ban_duration: 'none',
      });

      if (unban.error) {
        return {
          ok: false as const,
          message: 'The Auth account could not be restored, so office membership remains disabled.',
        };
      }
    }

    const statusResult = await supabase.rpc('set_firm_membership_status', {
      p_membership_id: data.membershipId,
      p_status: nextStatus,
      p_reason: data.reason,
    });
    const changed = statusResult.data?.[0] as MembershipStatusResult | undefined;

    if (statusResult.error || !changed) {
      return {
        ok: false as const,
        requiresMfa: statusResult.error?.message.includes('MFA-verified') ?? false,
        message: statusResult.error?.message ?? 'The office membership could not be changed.',
      };
    }

    let warning: string | null = null;

    if (data.action === 'disable' && officeSchema === 'public') {
      const ban = await getSupabaseAdminClient().auth.admin.updateUserById(changed.target_user_id, {
        ban_duration: '876000h',
      });

      if (ban.error) {
        warning = 'Office access is disabled immediately, but the Auth account ban could not be confirmed. Review the Supabase Auth account before restoration.';
      }
    }

    revalidatePath('/dashboard/settings/team');

    return {
      ok: true as const,
      warning,
      status: changed.current_status,
      message: data.action === 'disable'
        ? 'Office membership disabled. Active app access is revoked immediately.'
        : 'Office membership restored.',
    };
  } catch (error: unknown) {
    return {
      ok: false as const,
      message: error instanceof Error && error.message
        ? error.message
        : 'The office membership could not be changed.',
    };
  }
}
