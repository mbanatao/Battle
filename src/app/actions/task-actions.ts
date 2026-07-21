'use server';

import { revalidatePath } from 'next/cache';
import { z } from 'zod';
import { createClient } from '@/lib/supabase/server';

function errorMessage(error: unknown, fallback: string) {
  return error instanceof Error && error.message ? error.message : fallback;
}

const CreateTaskSchema = z.object({
  matterId: z.string().uuid(),
  title: z.string().min(2).max(300),
  description: z.string().optional(),
  priority: z.enum(['low', 'normal', 'high', 'urgent']).default('normal'),
  assignedTo: z.string().uuid().optional(),
  dueAt: z.string().datetime().optional(),
});

export async function createTask(data: z.infer<typeof CreateTaskSchema>) {
  try {
    const { matterId, title, description, priority, assignedTo, dueAt } = CreateTaskSchema.parse(data);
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
      .from('tasks')
      .insert({
        firm_id: membership.firm_id,
        matter_id: matterId,
        title,
        description,
        priority,
        assigned_to: assignedTo,
        due_at: dueAt,
        created_by: user.id,
      });

    if (error) throw error;

    revalidatePath(`/dashboard/matters/${matterId}`);
    return { ok: true };
  } catch (error: unknown) {
    return { ok: false, message: errorMessage(error, 'Failed to create task') };
  }
}

const UpdateTaskSchema = z.object({
  taskId: z.string().uuid(),
  matterId: z.string().uuid(),
  expectedVersion: z.number(),
  title: z.string().min(2).max(300),
  description: z.string().optional(),
  status: z.enum(['open', 'in_progress', 'in_review', 'completed', 'cancelled']),
  priority: z.enum(['low', 'normal', 'high', 'urgent']),
  assignedTo: z.string().uuid().nullable().optional(),
  dueAt: z.string().datetime().nullable().optional(),
});

export async function updateTaskWithConcurrency(data: z.infer<typeof UpdateTaskSchema>) {
  try {
    const {
      taskId,
      matterId,
      expectedVersion,
      title,
      description,
      status,
      priority,
      assignedTo,
      dueAt,
    } = UpdateTaskSchema.parse(data);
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

    const { error } = await supabase.rpc('update_task_concurrently', {
      p_firm_id: membership.firm_id,
      p_task_id: taskId,
      p_expected_version: expectedVersion,
      p_title: title,
      p_description: description,
      p_status: status,
      p_priority: priority,
      p_assigned_to: assignedTo,
      p_due_at: dueAt,
      p_actor_user_id: user.id,
    });

    if (error) throw error;

    revalidatePath(`/dashboard/matters/${matterId}`);
    revalidatePath('/dashboard/tasks');
    return { ok: true };
  } catch (error: unknown) {
    return { ok: false, message: errorMessage(error, 'Failed to update task') };
  }
}
