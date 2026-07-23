'use server';

import { revalidatePath } from 'next/cache';
import { z } from 'zod';
import { requireFirmContext } from '@/lib/auth/current-firm';
import { createClient } from '@/lib/supabase/server';
import {
  AssignNeedsReviewSchema,
  CancelNeedsReviewSchema,
  CreateNeedsReviewSchema,
  ResolveNeedsReviewSchema,
  StartNeedsReviewSchema,
  mapNeedsReviewError,
} from '@/lib/validation/needs-review';

function validationMessage(error: unknown, fallback: string): string {
  if (error instanceof z.ZodError) {
    return error.issues[0]?.message ?? fallback;
  }
  if (error instanceof Error && error.message) return error.message;
  return fallback;
}

const DASHBOARD_PATHS = ['/dashboard', '/dashboard/needs-review'] as const;

function revalidate() {
  for (const path of DASHBOARD_PATHS) revalidatePath(path);
}

export async function createNeedsReview(
  rawData: z.input<typeof CreateNeedsReviewSchema>,
) {
  try {
    const data = CreateNeedsReviewSchema.parse(rawData);
    const context = await requireFirmContext();
    const supabase = await createClient();

    const { data: itemId, error } = await supabase.rpc('create_needs_review', {
      p_firm_id: context.firm.id,
      p_source_workflow: data.sourceWorkflow,
      p_reason: data.reason,
      p_explanation: data.explanation ?? null,
      p_entered_snapshot: data.enteredSnapshot ?? {},
      p_request_id: crypto.randomUUID(),
      p_idempotency_key: data.idempotencyKey,
      p_source_table: data.sourceTable ?? null,
      p_source_record_id: data.sourceRecordId ?? null,
      p_assigned_reviewer_id: data.assignedReviewerId ?? null,
    });

    if (error || !itemId) {
      return {
        ok: false as const,
        message: mapNeedsReviewError(error, 'This item could not be sent for checking.'),
      };
    }

    revalidate();
    return {
      ok: true as const,
      itemId: itemId as string,
      message: 'Sent for checking. The office queue has it now.',
    };
  } catch (error: unknown) {
    return {
      ok: false as const,
      message: validationMessage(error, 'This item could not be sent for checking.'),
    };
  }
}

type StatusResult = { status: string; row_version: number };

function firstResult(result: unknown): StatusResult | null {
  if (Array.isArray(result) && result[0]) return result[0] as StatusResult;
  return null;
}

export async function assignNeedsReview(
  rawData: z.input<typeof AssignNeedsReviewSchema>,
) {
  try {
    const data = AssignNeedsReviewSchema.parse(rawData);
    await requireFirmContext();
    const supabase = await createClient();

    const { data: result, error } = await supabase.rpc('assign_needs_review', {
      p_item_id: data.itemId,
      p_reviewer_id: data.reviewerId,
      p_expected_row_version: data.expectedRowVersion,
      p_note: data.note || null,
    });

    const row = firstResult(result);
    if (error || !row) {
      return { ok: false as const, message: mapNeedsReviewError(error, 'The item could not be assigned.') };
    }

    revalidate();
    return { ok: true as const, status: row.status, rowVersion: row.row_version, message: 'Assigned to the reviewer.' };
  } catch (error: unknown) {
    return { ok: false as const, message: validationMessage(error, 'The item could not be assigned.') };
  }
}

export async function startNeedsReview(
  rawData: z.input<typeof StartNeedsReviewSchema>,
) {
  try {
    const data = StartNeedsReviewSchema.parse(rawData);
    await requireFirmContext();
    const supabase = await createClient();

    const { data: result, error } = await supabase.rpc('start_needs_review', {
      p_item_id: data.itemId,
      p_expected_row_version: data.expectedRowVersion,
      p_note: data.note || null,
    });

    const row = firstResult(result);
    if (error || !row) {
      return { ok: false as const, message: mapNeedsReviewError(error, 'The item could not be moved into review.') };
    }

    revalidate();
    return { ok: true as const, status: row.status, rowVersion: row.row_version, message: 'Now being checked.' };
  } catch (error: unknown) {
    return { ok: false as const, message: validationMessage(error, 'The item could not be moved into review.') };
  }
}

export async function resolveNeedsReview(
  rawData: z.input<typeof ResolveNeedsReviewSchema>,
) {
  try {
    const data = ResolveNeedsReviewSchema.parse(rawData);
    await requireFirmContext();
    const supabase = await createClient();

    const { data: result, error } = await supabase.rpc('resolve_needs_review', {
      p_item_id: data.itemId,
      p_resolution: data.resolution,
      p_expected_row_version: data.expectedRowVersion,
    });

    const row = firstResult(result);
    if (error || !row) {
      return { ok: false as const, message: mapNeedsReviewError(error, 'The item could not be resolved.') };
    }

    revalidate();
    return { ok: true as const, status: row.status, rowVersion: row.row_version, message: 'Marked as sorted out.' };
  } catch (error: unknown) {
    return { ok: false as const, message: validationMessage(error, 'The item could not be resolved.') };
  }
}

export async function cancelNeedsReview(
  rawData: z.input<typeof CancelNeedsReviewSchema>,
) {
  try {
    const data = CancelNeedsReviewSchema.parse(rawData);
    await requireFirmContext();
    const supabase = await createClient();

    const { data: result, error } = await supabase.rpc('cancel_needs_review', {
      p_item_id: data.itemId,
      p_note: data.note,
      p_expected_row_version: data.expectedRowVersion,
    });

    const row = firstResult(result);
    if (error || !row) {
      return { ok: false as const, message: mapNeedsReviewError(error, 'The item could not be cancelled.') };
    }

    revalidate();
    return { ok: true as const, status: row.status, rowVersion: row.row_version, message: 'Item cancelled.' };
  } catch (error: unknown) {
    return { ok: false as const, message: validationMessage(error, 'The item could not be cancelled.') };
  }
}
