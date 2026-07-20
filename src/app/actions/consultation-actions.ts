'use server';

import { createClient } from '@/lib/supabase/server';
import { z } from 'zod';
import { revalidatePath } from 'next/cache';

const ScheduleConsultationSchema = z.object({
  intakeId: z.string().uuid(),
  lawyerId: z.string().uuid(),
  scheduledStart: z.string().datetime(),
  durationMinutes: z.number().min(15).max(480),
  location: z.string().min(2)
});

export async function scheduleConsultation(data: z.infer<typeof ScheduleConsultationSchema>) {
  try {
    const { intakeId, lawyerId, scheduledStart, durationMinutes, location } = ScheduleConsultationSchema.parse(data);
    const supabase = createClient();
    
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return { ok: false, message: 'Not authenticated' };

    const { data: membership } = await supabase
      .from('firm_memberships')
      .select('firm_id')
      .eq('user_id', user.id)
      .eq('status', 'active')
      .single();

    if (!membership) return { ok: false, message: 'No firm membership' };

    // Verify intake status is cleared
    const { data: intake } = await supabase
      .from('intakes')
      .select('status')
      .eq('id', intakeId)
      .eq('firm_id', membership.firm_id)
      .single();

    if (!intake) return { ok: false, message: 'Intake not found' };
    if (intake.status !== 'cleared') {
      return { ok: false, message: 'Consultation blocked: Conflict check has not been cleared for this intake.' };
    }

    // Insert consultation (trigger handles double-booking)
    const { error: consultError } = await supabase
      .from('consultations')
      .insert({
        firm_id: membership.firm_id,
        intake_id: intakeId,
        scheduled_start: scheduledStart,
        duration_minutes: durationMinutes,
        assigned_lawyer_id: lawyerId,
        location
      });

    if (consultError) {
      if (consultError.message.includes('Double booking')) {
        return { ok: false, message: 'The selected lawyer is already booked for this time slot.' };
      }
      throw consultError;
    }

    // Update intake status to consultation_scheduled
    await supabase
      .from('intakes')
      .update({ status: 'consultation_scheduled' })
      .eq('id', intakeId);

    revalidatePath(`/dashboard/intakes/${intakeId}/schedule`);
    revalidatePath(`/dashboard`);
    return { ok: true };
  } catch (err: any) {
    return { ok: false, message: err.message || 'Failed to schedule consultation' };
  }
}
