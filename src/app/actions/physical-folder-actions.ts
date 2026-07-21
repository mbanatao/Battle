'use server';

import { revalidatePath } from 'next/cache';
import { z } from 'zod';
import { requireFirmContext } from '@/lib/auth/current-firm';
import { createClient } from '@/lib/supabase/server';

const optionalShortText = z.string().trim().max(120).optional();

const RegisterPhysicalFolderSchema = z.object({
  matterId: z.string().uuid(),
  folderCode: z
    .string()
    .trim()
    .min(3)
    .max(64)
    .transform((value) => value.toUpperCase())
    .refine((value) => /^[A-Z0-9][A-Z0-9._-]{2,63}$/.test(value), {
      message: 'Use only capital letters, numbers, dots, underscores or dashes.',
    }),
  volumeNumber: z.number().int().min(1).max(999),
  cabinet: z.string().trim().min(1).max(120),
  drawer: optionalShortText,
  shelf: optionalShortText,
  note: z.string().trim().max(2000).optional(),
});

const MovePhysicalFolderSchema = z.object({
  folderId: z.string().uuid(),
  matterId: z.string().uuid(),
  action: z.enum([
    'relocated',
    'checked_out',
    'returned',
    'marked_missing',
    'found',
    'archived',
  ]),
  cabinet: optionalShortText,
  drawer: optionalShortText,
  shelf: optionalShortText,
  holderName: z.string().trim().max(180).optional(),
  expectedReturnAt: z.string().datetime().optional(),
  note: z.string().trim().max(2000).optional(),
});

export async function registerPhysicalFolder(
  rawData: z.input<typeof RegisterPhysicalFolderSchema>,
) {
  try {
    const data = RegisterPhysicalFolderSchema.parse(rawData);
    await requireFirmContext();
    const supabase = await createClient();

    const { data: folderId, error } = await supabase.rpc('register_physical_folder', {
      p_matter_id: data.matterId,
      p_folder_code: data.folderCode,
      p_volume_number: data.volumeNumber,
      p_cabinet: data.cabinet,
      p_drawer: data.drawer || null,
      p_shelf: data.shelf || null,
      p_note: data.note || null,
    });

    if (error || !folderId) {
      return {
        ok: false as const,
        message: error?.message ?? 'The physical folder could not be registered.',
      };
    }

    revalidatePath('/dashboard');
    revalidatePath('/dashboard/folders');
    revalidatePath(`/dashboard/matters/${data.matterId}`);

    return {
      ok: true as const,
      folderId: folderId as string,
      message: 'Physical folder registered with its first location entry.',
    };
  } catch (error: unknown) {
    return {
      ok: false as const,
      message:
        error instanceof Error && error.message
          ? error.message
          : 'The physical folder could not be registered.',
    };
  }
}

export async function movePhysicalFolder(
  rawData: z.input<typeof MovePhysicalFolderSchema>,
) {
  try {
    const data = MovePhysicalFolderSchema.parse(rawData);
    await requireFirmContext();
    const supabase = await createClient();

    const { data: result, error } = await supabase.rpc('record_physical_folder_movement', {
      p_folder_id: data.folderId,
      p_action: data.action,
      p_cabinet: data.cabinet || null,
      p_drawer: data.drawer === undefined ? null : data.drawer,
      p_shelf: data.shelf === undefined ? null : data.shelf,
      p_holder_name: data.holderName || null,
      p_holder_user_id: null,
      p_expected_return_at: data.expectedReturnAt || null,
      p_note: data.note || null,
    });

    if (error || !result?.[0]) {
      return {
        ok: false as const,
        message: error?.message ?? 'The folder movement could not be recorded.',
      };
    }

    revalidatePath('/dashboard');
    revalidatePath('/dashboard/folders');
    revalidatePath(`/dashboard/folders/${data.folderId}`);
    revalidatePath(`/dashboard/matters/${data.matterId}`);

    return {
      ok: true as const,
      status: result[0].status as string,
      rowVersion: result[0].row_version as number,
      message: 'Folder location and movement history were updated together.',
    };
  } catch (error: unknown) {
    return {
      ok: false as const,
      message:
        error instanceof Error && error.message
          ? error.message
          : 'The folder movement could not be recorded.',
    };
  }
}
