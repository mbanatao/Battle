'use server';

import { z } from 'zod';
import { createClient } from '@/lib/supabase/server';

const RequestSignatureSchema = z.object({
  matterId: z.string().uuid(),
  documentVersionId: z.string().uuid(),
  signerName: z.string().min(2),
  signerEmail: z.string().email(),
});

const NOT_LIVE_MESSAGE =
  'DocuSign is not connected to a live provider. No envelope was created and no signature request was sent.';

export async function requestSignature(data: z.infer<typeof RequestSignatureSchema>) {
  try {
    RequestSignatureSchema.parse(data);
    const supabase = await createClient();

    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return { ok: false, message: 'Not authenticated' };

    return { ok: false, message: NOT_LIVE_MESSAGE };
  } catch (error: unknown) {
    return {
      ok: false,
      message: error instanceof Error && error.message
        ? error.message
        : 'Failed to validate the signature request',
    };
  }
}
