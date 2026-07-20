'use server';

import { createClient } from '@/lib/supabase/server';
import { z } from 'zod';
import { revalidatePath } from 'next/cache';

const AddNoteSchema = z.object({
  matterId: z.string().uuid(),
  content: z.string().min(1),
  visibility: z.enum(['internal', 'portal']).default('internal'),
});

export async function addMatterNote(data: z.infer<typeof AddNoteSchema>) {
  try {
    const { matterId, content, visibility } = AddNoteSchema.parse(data);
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
      .from('matter_notes')
      .insert({
        firm_id: membership.firm_id,
        matter_id: matterId,
        author_id: user.id,
        content,
        visibility
      });

    if (error) throw error;

    revalidatePath(`/dashboard/matters/${matterId}`);
    return { ok: true };
  } catch (err: any) {
    return { ok: false, message: err.message || 'Failed to add note' };
  }
}

const AddChronologySchema = z.object({
  matterId: z.string().uuid(),
  occurredAt: z.string().datetime(),
  title: z.string().min(3),
  facts: z.string().min(5),
});

export async function addChronologyEvent(data: z.infer<typeof AddChronologySchema>) {
  try {
    const { matterId, occurredAt, title, facts } = AddChronologySchema.parse(data);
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
      .from('matter_chronology_events')
      .insert({
        firm_id: membership.firm_id,
        matter_id: matterId,
        occurred_at: occurredAt,
        title,
        facts,
        author_id: user.id
      });

    if (error) throw error;

    revalidatePath(`/dashboard/matters/${matterId}`);
    return { ok: true };
  } catch (err: any) {
    return { ok: false, message: err.message || 'Failed to add event' };
  }
}
