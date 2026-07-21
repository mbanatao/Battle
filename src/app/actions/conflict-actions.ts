'use server';

import { revalidatePath } from 'next/cache';
import { z } from 'zod';
import { createClient } from '@/lib/supabase/server';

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
      .select('id, revision_history')
      .eq('intake_id', intakeId)
      .eq('firm_id', membership.firm_id)
      .single();

    if (existing) {
      const revisionHistory = Array.isArray(existing.revision_history)
        ? existing.revision_history
        : [];
      const newHistory = [
        ...revisionHistory,
        { content, status, date: new Date().toISOString() },
      ];
      const { error } = await supabase
        .from('recommendations')
        .update({ content, status, revision_history: newHistory })
        .eq('id', existing.id);
      if (error) throw error;
    } else {
      const history = [{ content, status, date: new Date().toISOString() }];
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

    const newStatus = disposition === 'clear'
      ? 'cleared'
      : disposition === 'block'
        ? 'rejected'
        : 'conflict_review';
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
