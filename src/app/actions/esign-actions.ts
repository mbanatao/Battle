'use server';

import { createClient } from '@/lib/supabase/server';
import { z } from 'zod';
import { revalidatePath } from 'next/cache';
import { DocuSignService } from '@/lib/integrations/esign/docusign';

const RequestSignatureSchema = z.object({
  matterId: z.string().uuid(),
  documentVersionId: z.string().uuid(),
  signerName: z.string().min(2),
  signerEmail: z.string().email(),
});

export async function requestSignature(data: z.infer<typeof RequestSignatureSchema>) {
  try {
    const { matterId, documentVersionId, signerName, signerEmail } = RequestSignatureSchema.parse(data);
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

    const docusign = new DocuSignService(membership.firm_id);
    const signers = [{ name: signerName, email: signerEmail, role: 'Signer' }];
    
    await docusign.sendForSignature(documentVersionId, signers, user.id, matterId);

    revalidatePath(`/dashboard/matters/${matterId}/signatures`);
    return { ok: true };
  } catch (err: any) {
    return { ok: false, message: err.message || 'Failed to request signature' };
  }
}
