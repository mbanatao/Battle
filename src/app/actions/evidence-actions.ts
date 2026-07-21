'use server';

import { revalidatePath } from 'next/cache';
import { z } from 'zod';
import { createClient } from '@/lib/supabase/server';

const CreateEvidenceSchema = z.object({
  matterId: z.string().uuid(),
  identifier: z.string().min(1),
  description: z.string().min(1),
  source: z.string().min(1),
  acquiredAt: z.string().datetime(),
  location: z.string().optional(),
});

export async function createEvidence(data: z.infer<typeof CreateEvidenceSchema>) {
  try {
    const { matterId, identifier, description, source, acquiredAt, location } = CreateEvidenceSchema.parse(data);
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

    const { data: evidence, error } = await supabase
      .from('evidence_items')
      .insert({
        firm_id: membership.firm_id,
        matter_id: matterId,
        identifier,
        description,
        source,
        collector_id: user.id,
        acquired_at: acquiredAt,
        location,
      })
      .select()
      .single();

    if (error) throw error;

    const { error: custodyError } = await supabase
      .from('evidence_custody_events')
      .insert({
        firm_id: membership.firm_id,
        evidence_id: evidence.id,
        event_type: 'acquired',
        actor_id: user.id,
        notes: 'Initial acquisition',
      });

    if (custodyError) throw custodyError;

    revalidatePath(`/dashboard/matters/${matterId}/evidence`);
    return { ok: true };
  } catch (error: unknown) {
    return {
      ok: false,
      message: error instanceof Error && error.message
        ? error.message
        : 'Failed to record evidence',
    };
  }
}
