'use server';

import { revalidatePath } from 'next/cache';
import { z } from 'zod';
import { createClient } from '@/lib/supabase/server';

const GenerateDocumentSchema = z.object({
  matterId: z.string().uuid(),
  templateVersionId: z.string().uuid(),
  inputSnapshot: z.record(z.unknown()),
});

export async function generateDocument(data: z.infer<typeof GenerateDocumentSchema>) {
  try {
    const { matterId, templateVersionId, inputSnapshot } = GenerateDocumentSchema.parse(data);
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
      .from('document_generation_jobs')
      .insert({
        firm_id: membership.firm_id,
        matter_id: matterId,
        template_version_id: templateVersionId,
        input_snapshot: inputSnapshot,
        status: 'pending',
        requested_by: user.id,
      });

    if (error) throw error;

    revalidatePath(`/dashboard/matters/${matterId}/vault`);
    return { ok: true };
  } catch (error: unknown) {
    return {
      ok: false,
      message: error instanceof Error && error.message
        ? error.message
        : 'Failed to request document generation',
    };
  }
}
