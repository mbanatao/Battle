'use server';

import { createClient } from '@/lib/supabase/server';
import { z } from 'zod';
import { revalidatePath } from 'next/cache';

const GenerateDocumentSchema = z.object({
  matterId: z.string().uuid(),
  templateVersionId: z.string().uuid(),
  inputSnapshot: z.record(z.any()),
});

export async function generateDocument(data: z.infer<typeof GenerateDocumentSchema>) {
  try {
    const { matterId, templateVersionId, inputSnapshot } = GenerateDocumentSchema.parse(data);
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

    // Create the generation job
    const { error } = await supabase
      .from('document_generation_jobs')
      .insert({
        firm_id: membership.firm_id,
        matter_id: matterId,
        template_version_id: templateVersionId,
        input_snapshot: inputSnapshot,
        status: 'pending',
        requested_by: user.id
      });

    if (error) throw error;

    revalidatePath(`/dashboard/matters/${matterId}/vault`);
    return { ok: true };
  } catch (err: any) {
    return { ok: false, message: err.message || 'Failed to request document generation' };
  }
}
