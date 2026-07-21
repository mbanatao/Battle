'use server';

import { revalidatePath } from 'next/cache';
import { z } from 'zod';
import { createClient } from '@/lib/supabase/server';

function errorMessage(error: unknown, fallback: string) {
  return error instanceof Error && error.message ? error.message : fallback;
}

const CreateEventSchema = z.object({
  matterId: z.string().uuid(),
  title: z.string().min(2),
  startAt: z.string().datetime(),
  endAt: z.string().datetime(),
  eventType: z.string().default('meeting'),
  location: z.string().optional(),
});

export async function createEvent(data: z.infer<typeof CreateEventSchema>) {
  try {
    const { matterId, title, startAt, endAt, eventType, location } = CreateEventSchema.parse(data);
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
      .from('events')
      .insert({
        firm_id: membership.firm_id,
        matter_id: matterId,
        title,
        start_at: startAt,
        end_at: endAt,
        event_type: eventType,
        location,
        organizer_id: user.id,
      });

    if (error) throw error;

    revalidatePath(`/dashboard/matters/${matterId}/events`);
    return { ok: true };
  } catch (error: unknown) {
    return { ok: false, message: errorMessage(error, 'Failed to create event') };
  }
}

const CreateDeadlineSchema = z.object({
  matterId: z.string().uuid(),
  title: z.string().min(2),
  dueDate: z.string().datetime(),
  severity: z.enum(['low', 'medium', 'high', 'critical']).default('high'),
});

export async function createDeadline(data: z.infer<typeof CreateDeadlineSchema>) {
  try {
    const { matterId, title, dueDate, severity } = CreateDeadlineSchema.parse(data);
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
      .from('deadlines')
      .insert({
        firm_id: membership.firm_id,
        matter_id: matterId,
        title,
        due_date: dueDate,
        severity,
      });

    if (error) throw error;

    revalidatePath(`/dashboard/matters/${matterId}/events`);
    return { ok: true };
  } catch (error: unknown) {
    return { ok: false, message: errorMessage(error, 'Failed to create deadline') };
  }
}

const UpdateDeadlineSchema = z.object({
  deadlineId: z.string().uuid(),
  matterId: z.string().uuid(),
  expectedVersion: z.number(),
  title: z.string().min(2),
  dueDate: z.string().datetime(),
  reason: z.string().min(5),
});

export async function updateDeadlineConcurrently(data: z.infer<typeof UpdateDeadlineSchema>) {
  try {
    const { deadlineId, matterId, expectedVersion, title, dueDate, reason } = UpdateDeadlineSchema.parse(data);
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

    const { error } = await supabase.rpc('update_deadline_concurrently', {
      p_firm_id: membership.firm_id,
      p_deadline_id: deadlineId,
      p_expected_version: expectedVersion,
      p_title: title,
      p_due_date: dueDate,
      p_reason: reason,
      p_actor_user_id: user.id,
    });

    if (error) throw error;

    revalidatePath(`/dashboard/matters/${matterId}/events`);
    return { ok: true };
  } catch (error: unknown) {
    return { ok: false, message: errorMessage(error, 'Failed to update deadline') };
  }
}
