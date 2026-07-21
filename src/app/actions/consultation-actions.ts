'use server';

import { revalidatePath } from 'next/cache';
import { z } from 'zod';
import { createClient } from '@/lib/supabase/server';

const ScheduleConsultationSchema = z.object({
  intakeId: z.string().uuid(),
  lawyerId: z.string().uuid(),
  scheduledStart: z.string().datetime(),
  durationMinutes: z.number().min(15).max(480),
  location: z.string().min(2),
});

export async function scheduleConsultation(data: z.infer<typeof ScheduleConsultationSchema>) {
  try {
    const { intakeId, lawyerId, scheduledStart, durationMinutes, location } = ScheduleConsultationSchema.parse(data);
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

    const { data: intake } = await supabase
      .from('intakes')
      .select('id')
      .eq('id', intakeId)
      .eq('firm_id', membership.firm_id)
      .single();

    if (!intake) return { ok: false, message: 'Intake not found' };

    // The database (require_conflict_clearance trigger) is the authoritative
    // gate; this check only surfaces a clearer message before the round-trip.
    // Clearance is a recorded lawyer `clear` decision, not the mutable
    // intake.status, so scheduling cannot be reached without one.
    const { data: clearance } = await supabase
      .from('conflict_decisions')
      .select('id')
      .eq('firm_id', membership.firm_id)
      .eq('intake_id', intakeId)
      .eq('disposition', 'clear')
      .maybeSingle();

    if (!clearance) {
      return { ok: false, message: 'Consultation blocked: the conflict check has not been cleared for this intake.' };
    }

    const { error: consultError } = await supabase
      .from('consultations')
      .insert({
        firm_id: membership.firm_id,
        intake_id: intakeId,
        scheduled_start: scheduledStart,
        duration_minutes: durationMinutes,
        assigned_lawyer_id: lawyerId,
        location,
      });

    if (consultError) {
      if (consultError.message.includes('Double booking')) {
        return { ok: false, message: 'The selected lawyer is already booked for this time slot.' };
      }
      throw consultError;
    }

    const { error: intakeError } = await supabase
      .from('intakes')
      .update({ status: 'consultation_scheduled' })
      .eq('id', intakeId)
      .eq('firm_id', membership.firm_id);

    if (intakeError) throw intakeError;

    revalidatePath(`/dashboard/intakes/${intakeId}/schedule`);
    revalidatePath('/dashboard');
    return { ok: true };
  } catch (error: unknown) {
    return {
      ok: false,
      message: error instanceof Error && error.message
        ? error.message
        : 'Failed to schedule consultation',
    };
  }
}
