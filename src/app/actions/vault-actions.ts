'use server';

import { revalidatePath } from 'next/cache';
import { z } from 'zod';
import { createClient } from '@/lib/supabase/server';

const CreateFolderSchema = z.object({
  matterId: z.string().uuid(),
  name: z.string().min(1).max(255),
  parentId: z.string().uuid().optional(),
});

export async function createFolder(data: z.infer<typeof CreateFolderSchema>) {
  try {
    const { matterId, name, parentId } = CreateFolderSchema.parse(data);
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
      .from('document_folders')
      .insert({
        firm_id: membership.firm_id,
        matter_id: matterId,
        name,
        parent_id: parentId,
      });

    if (error) throw error;

    revalidatePath(`/dashboard/matters/${matterId}/vault`);
    return { ok: true };
  } catch (error: unknown) {
    return {
      ok: false,
      message: error instanceof Error && error.message
        ? error.message
        : 'Failed to create folder',
    };
  }
}
