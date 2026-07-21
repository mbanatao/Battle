'use server';

import { revalidatePath } from 'next/cache';
import { z } from 'zod';
import { createClient } from '@/lib/supabase/server';
import {
  isLockedStatus,
  recommendationTransitionAllowed,
  type RecommendationStatus,
} from '@/lib/validation/recommendation';
import { intakeTransitionAllowed, type IntakeStatus } from '@/lib/validation/intake';

const LAWYER_ROLES = ['firm_admin', 'managing_partner', 'partner'];

type RevisionEntry = {
  content: string;
  status: RecommendationStatus;
  actor_id: string;
  note?: string;
  date: string;
};

function errorMessage(error: unknown, fallback: string) {
  return error instanceof Error && error.message ? error.message : fallback;
}

export async function executeConflictSearch(intakeId: string) {
  try {
    z.string().uuid().parse(intakeId);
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

    const { data, error } = await supabase.rpc('execute_conflict_search', {
      p_firm_id: membership.firm_id,
      p_intake_id: intakeId,
      p_actor_user_id: user.id,
    });

    if (error) throw error;

    revalidatePath(`/dashboard/intakes/${intakeId}/conflict`);
    return { ok: true, checkId: data };
  } catch (error: unknown) {
    return { ok: false, message: errorMessage(error, 'Failed to execute search') };
  }
}

const RecommendationSchema = z.object({
  intakeId: z.string().uuid(),
  content: z.string().min(5),
  status: z.enum(['draft', 'ready_for_review']),
});

export async function saveRecommendation(data: z.infer<typeof RecommendationSchema>) {
  try {
    const { intakeId, content, status } = RecommendationSchema.parse(data);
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

    const { data: existing } = await supabase
      .from('recommendations')
      .select('id, status, revision_history')
      .eq('intake_id', intakeId)
      .eq('firm_id', membership.firm_id)
      .maybeSingle();

    if (existing) {
      const currentStatus = existing.status as RecommendationStatus;
      if (isLockedStatus(currentStatus)) {
        return { ok: false, message: 'This recommendation is locked and can no longer be edited.' };
      }
      if (!recommendationTransitionAllowed(currentStatus, status)) {
        return { ok: false, message: `Cannot move recommendation from ${currentStatus} to ${status}.` };
      }
      const revisionHistory = (Array.isArray(existing.revision_history)
        ? existing.revision_history
        : []) as RevisionEntry[];
      const newHistory: RevisionEntry[] = [
        ...revisionHistory,
        { content, status, actor_id: user.id, date: new Date().toISOString() },
      ];
      const { error } = await supabase
        .from('recommendations')
        .update({ content, status, revision_history: newHistory })
        .eq('id', existing.id);
      if (error) throw error;
    } else {
      const history: RevisionEntry[] = [
        { content, status, actor_id: user.id, date: new Date().toISOString() },
      ];
      const { error } = await supabase
        .from('recommendations')
        .insert({
          firm_id: membership.firm_id,
          intake_id: intakeId,
          author_id: user.id,
          status,
          content,
          revision_history: history,
        });
      if (error) throw error;
    }

    revalidatePath(`/dashboard/intakes/${intakeId}/conflict`);
    return { ok: true };
  } catch (error: unknown) {
    return { ok: false, message: errorMessage(error, 'Failed to save recommendation') };
  }
}

const ReviewRecommendationSchema = z.object({
  intakeId: z.string().uuid(),
  status: z.enum(['returned', 'accepted', 'superseded']),
  note: z.string().max(2000).optional(),
});

// Lawyer-only lifecycle decision on Dan's recommendation. The database triggers
// in migration 202607210018 are the authoritative gate; this check only gives a
// clearer message before the round-trip.
export async function reviewRecommendation(data: z.infer<typeof ReviewRecommendationSchema>) {
  try {
    const { intakeId, status, note } = ReviewRecommendationSchema.parse(data);
    const supabase = await createClient();

    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return { ok: false, message: 'Not authenticated' };

    const { data: membership } = await supabase
      .from('firm_memberships')
      .select('firm_id, role')
      .eq('user_id', user.id)
      .eq('status', 'active')
      .single();

    if (!membership) return { ok: false, message: 'No firm membership' };
    if (!LAWYER_ROLES.includes(membership.role)) {
      return { ok: false, message: 'Only an authorized lawyer may accept, return or supersede a recommendation.' };
    }

    const { data: existing } = await supabase
      .from('recommendations')
      .select('id, status, content, revision_history')
      .eq('intake_id', intakeId)
      .eq('firm_id', membership.firm_id)
      .maybeSingle();

    if (!existing) return { ok: false, message: 'No recommendation to review.' };

    const currentStatus = existing.status as RecommendationStatus;
    if (!recommendationTransitionAllowed(currentStatus, status)) {
      return { ok: false, message: `Cannot move recommendation from ${currentStatus} to ${status}.` };
    }

    const revisionHistory = (Array.isArray(existing.revision_history)
      ? existing.revision_history
      : []) as RevisionEntry[];
    const newHistory: RevisionEntry[] = [
      ...revisionHistory,
      {
        content: existing.content as string,
        status,
        actor_id: user.id,
        ...(note ? { note } : {}),
        date: new Date().toISOString(),
      },
    ];

    const { error } = await supabase
      .from('recommendations')
      .update({ status, revision_history: newHistory })
      .eq('id', existing.id);
    if (error) throw error;

    revalidatePath(`/dashboard/intakes/${intakeId}/conflict`);
    return { ok: true };
  } catch (error: unknown) {
    return { ok: false, message: errorMessage(error, 'Failed to review recommendation') };
  }
}

const DecisionSchema = z.object({
  intakeId: z.string().uuid(),
  checkId: z.string().uuid(),
  disposition: z.enum(['clear', 'block', 'request_info']),
  conditions: z.string().optional(),
});

export async function recordConflictDecision(data: z.infer<typeof DecisionSchema>) {
  try {
    const { intakeId, checkId, disposition, conditions } = DecisionSchema.parse(data);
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

    const newStatus: IntakeStatus = disposition === 'clear'
      ? 'cleared'
      : disposition === 'block'
        ? 'rejected'
        : 'conflict_review';

    // Validate the intake transition before writing the immutable decision so an
    // illegal state change cannot leave an orphaned decision row. The database
    // trigger remains the authoritative gate.
    const { data: intakeRow } = await supabase
      .from('intakes')
      .select('status')
      .eq('id', intakeId)
      .eq('firm_id', membership.firm_id)
      .single();

    if (!intakeRow) return { ok: false, message: 'Intake not found' };
    if (!intakeTransitionAllowed(intakeRow.status as IntakeStatus, newStatus)) {
      return { ok: false, message: `Cannot move this intake from ${intakeRow.status} to ${newStatus}.` };
    }

    const { error } = await supabase
      .from('conflict_decisions')
      .insert({
        firm_id: membership.firm_id,
        intake_id: intakeId,
        check_id: checkId,
        disposition,
        conditions,
        lawyer_id: user.id,
      });

    if (error) throw error;

    const { error: intakeError } = await supabase
      .from('intakes')
      .update({ status: newStatus })
      .eq('id', intakeId)
      .eq('firm_id', membership.firm_id);

    if (intakeError) throw intakeError;

    revalidatePath(`/dashboard/intakes/${intakeId}/conflict`);
    revalidatePath('/dashboard');
    return { ok: true };
  } catch (error: unknown) {
    return { ok: false, message: errorMessage(error, 'Failed to record decision') };
  }
}
