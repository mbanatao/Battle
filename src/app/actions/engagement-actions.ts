'use server';

import { revalidatePath } from 'next/cache';
import { z } from 'zod';
import { createClient } from '@/lib/supabase/server';

function errorMessage(error: unknown, fallback: string) {
  return error instanceof Error && error.message ? error.message : fallback;
}

const CreateEngagementSchema = z.object({
  intakeId: z.string().uuid(),
  engagementType: z.string().min(2),
  scopeOfWork: z.string().min(5),
});

export async function createEngagement(data: z.infer<typeof CreateEngagementSchema>) {
  try {
    const { intakeId, engagementType, scopeOfWork } = CreateEngagementSchema.parse(data);
    const supabase = await createClient();

    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return { ok: false, message: 'Not authenticated' };

    const { data: membership } = await supabase
      .from('firm_memberships')
      .select('firm_id')
      .eq('user_id', user.id)
      .eq('status', 'active')
      .single();

    if (!membership) return { ok: false, message: 'No firm membership' };

    const { error } = await supabase
      .from('engagements')
      .insert({
        firm_id: membership.firm_id,
        intake_id: intakeId,
        engagement_type: engagementType,
        scope_of_work: scopeOfWork,
      });

    if (error) throw error;

    revalidatePath(`/dashboard/intakes/${intakeId}/engagement`);
    return { ok: true };
  } catch (error: unknown) {
    return { ok: false, message: errorMessage(error, 'Failed to create engagement') };
  }
}

const ConvertIntakeSchema = z.object({
  intakeId: z.string().uuid(),
  matterNumber: z.string().min(3),
  title: z.string().min(5).max(300),
  responsibleLawyerId: z.string().uuid(),
  clientContactId: z.string().uuid(),
});

export async function convertIntakeToMatter(data: z.infer<typeof ConvertIntakeSchema>) {
  try {
    const { intakeId, matterNumber, title, responsibleLawyerId, clientContactId } = ConvertIntakeSchema.parse(data);
    const supabase = await createClient();

    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return { ok: false, message: 'Not authenticated' };

    const { data: membership } = await supabase
      .from('firm_memberships')
      .select('firm_id')
      .eq('user_id', user.id)
      .eq('status', 'active')
      .single();

    if (!membership) return { ok: false, message: 'No firm membership' };

    const { data: matterId, error } = await supabase.rpc('convert_intake_to_matter', {
      p_firm_id: membership.firm_id,
      p_intake_id: intakeId,
      p_actor_user_id: user.id,
      p_matter_number: matterNumber,
      p_title: title,
      p_responsible_lawyer_id: responsibleLawyerId,
      p_client_contact_id: clientContactId,
    });

    if (error) throw error;

    revalidatePath(`/dashboard/intakes/${intakeId}/engagement`);
    revalidatePath('/dashboard/matters');
    return { ok: true, matterId };
  } catch (error: unknown) {
    return { ok: false, message: errorMessage(error, 'Failed to convert intake to matter') };
  }
}
