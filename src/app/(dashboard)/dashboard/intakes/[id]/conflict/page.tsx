import { notFound } from 'next/navigation';
import { PageHeader } from '@/components/dashboard/PageHeader';
import { requireFirmContext } from '@/lib/auth/current-firm';
import { createClient } from '@/lib/supabase/server';
import {
  RECOMMENDATION_STATUS_LABELS,
  isLockedStatus,
  type RecommendationStatus,
} from '@/lib/validation/recommendation';
import { ExecuteSearchButton } from './ExecuteSearchButton';
import { LawyerDecisionForm } from './LawyerDecisionForm';
import { RecommendationForm } from './RecommendationForm';
import { RecommendationReview } from './RecommendationReview';

type ConflictCandidate = {
  id: string;
  score: number | string | null;
  match_reasons: string | null;
};

type ConflictDecision = {
  disposition: 'clear' | 'block' | 'request_info';
  conditions: string | null;
  created_at: string;
};

type RevisionEntry = {
  status?: string;
  note?: string;
  date?: string;
};

export default async function ConflictReviewPage({ params }: { params: { id: string } }) {
  const context = await requireFirmContext();
  const supabase = await createClient();
  const role = context.membership.role;
  const isLawyer = ['firm_admin', 'managing_partner', 'partner'].includes(role);
  const isAssociate = role === 'associate' || isLawyer;

  const { data: intake } = await supabase
    .from('intakes')
    .select('*, parties:intake_parties(*)')
    .eq('firm_id', context.firm.id)
    .eq('id', params.id)
    .single();

  if (!intake) notFound();

  const { data: check } = await supabase
    .from('conflict_checks')
    .select('*, candidates:conflict_candidates(*)')
    .eq('firm_id', context.firm.id)
    .eq('intake_id', intake.id)
    .order('created_at', { ascending: false })
    .limit(1)
    .single();

  const { data: recommendation } = await supabase
    .from('recommendations')
    .select('*')
    .eq('firm_id', context.firm.id)
    .eq('intake_id', intake.id)
    .maybeSingle();

  const { data: decisionRows } = await supabase
    .from('conflict_decisions')
    .select('disposition, conditions, created_at')
    .eq('firm_id', context.firm.id)
    .eq('intake_id', intake.id)
    .order('created_at', { ascending: false });

  const decisions = (decisionRows ?? []) as ConflictDecision[];
  const latestDecision = decisions[0] ?? null;
  const finalDecision = decisions.find(
    (d) => d.disposition === 'clear' || d.disposition === 'block',
  ) ?? null;

  const candidates = (check?.candidates ?? []) as ConflictCandidate[];
  const recommendationStatus = recommendation?.status as RecommendationStatus | undefined;
  const recommendationLocked = recommendationStatus ? isLockedStatus(recommendationStatus) : false;
  const canEditRecommendation = isAssociate && !finalDecision && !recommendationLocked;
  const canReviewRecommendation = isLawyer && recommendationStatus === 'ready_for_review';
  const revisionHistory = (Array.isArray(recommendation?.revision_history)
    ? recommendation?.revision_history
    : []) as RevisionEntry[];

  return (
    <div className="space-y-8">
      <PageHeader
        eyebrow="Conflict Review"
        title={`Review for ${intake.intake_reference}`}
        description="Run historical matching, prepare the recommendation, and record the final lawyer decision."
      />

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div className="space-y-6">
          <div className="rounded-lg border border-border bg-card p-6 shadow-sm">
            <div className="mb-4 flex items-center justify-between">
              <h3 className="text-lg font-semibold">Conflict Candidates</h3>
              {(!check || check.status !== 'completed') && (
                <ExecuteSearchButton intakeId={intake.id} />
              )}
            </div>

            {check ? (
              candidates.length > 0 ? (
                <ul className="divide-y divide-border">
                  {candidates.map((candidate) => (
                    <li key={candidate.id} className="py-3 text-sm">
                      <p className="font-medium text-destructive">Possible Match (Score: {candidate.score ?? 'n/a'})</p>
                      <p className="text-muted-foreground">{candidate.match_reasons ?? 'No match reason recorded.'}</p>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="text-sm font-medium text-emerald-600">No direct historical conflicts found.</p>
              )
            ) : (
              <p className="text-sm text-muted-foreground">Search not run yet.</p>
            )}
          </div>

          <div className="rounded-lg border border-border bg-card p-6 shadow-sm">
            <h3 className="mb-4 text-lg font-semibold">Dan&apos;s Recommendation</h3>
            {recommendation ? (
              <div className="space-y-2 text-sm">
                <span className="inline-block rounded-full bg-blue-100 px-2 py-1 text-xs font-medium text-blue-800">
                  {RECOMMENDATION_STATUS_LABELS[recommendationStatus ?? 'draft']}
                </span>
                <p className="whitespace-pre-wrap rounded bg-muted/50 p-3">{recommendation.content}</p>
              </div>
            ) : null}

            {canEditRecommendation && (
              <RecommendationForm
                intakeId={intake.id}
                initialContent={recommendation?.content || ''}
                initialStatus={recommendationStatus || 'draft'}
              />
            )}

            {canReviewRecommendation && <RecommendationReview intakeId={intake.id} />}

            {recommendationLocked && (
              <p className="mt-3 text-xs text-muted-foreground">
                This recommendation is {RECOMMENDATION_STATUS_LABELS[recommendationStatus ?? 'draft']} and locked from further edits.
              </p>
            )}

            {!isAssociate && !recommendation && (
              <p className="text-sm text-muted-foreground">No recommendation provided.</p>
            )}

            {revisionHistory.length > 0 && (
              <details className="mt-4 text-xs text-muted-foreground">
                <summary className="cursor-pointer font-medium">Revision history ({revisionHistory.length})</summary>
                <ul className="mt-2 space-y-1">
                  {revisionHistory.map((entry, index) => (
                    <li key={index} className="flex justify-between gap-2 border-b border-border/50 py-1">
                      <span>{RECOMMENDATION_STATUS_LABELS[(entry.status as RecommendationStatus) ?? 'draft'] ?? entry.status}{entry.note ? ` — ${entry.note}` : ''}</span>
                      <span>{entry.date ? new Date(entry.date).toLocaleString() : ''}</span>
                    </li>
                  ))}
                </ul>
              </details>
            )}
          </div>
        </div>

        <div className="space-y-6">
          <div className="rounded-lg border border-border bg-card p-6 shadow-sm">
            <h3 className="mb-4 text-lg font-semibold">Final Decision</h3>
            {finalDecision ? (
              <div className="space-y-2 text-sm">
                <span className={`inline-block rounded-full px-2 py-1 text-xs font-medium capitalize ${finalDecision.disposition === 'clear' ? 'bg-emerald-100 text-emerald-800' : 'bg-destructive/10 text-destructive'}`}>
                  {finalDecision.disposition.replace('_', ' ')}
                </span>
                {finalDecision.conditions && (
                  <p className="whitespace-pre-wrap rounded bg-muted/50 p-3">{finalDecision.conditions}</p>
                )}
                <p className="text-xs text-muted-foreground">Recorded {new Date(finalDecision.created_at).toLocaleString()}. This decision is final and cannot be changed.</p>
              </div>
            ) : (
              <>
                {latestDecision?.disposition === 'request_info' && (
                  <div className="mb-4 rounded bg-amber-50 p-3 text-sm text-amber-800">
                    <p className="font-medium">More information requested</p>
                    {latestDecision.conditions && (
                      <p className="mt-1 whitespace-pre-wrap">{latestDecision.conditions}</p>
                    )}
                  </div>
                )}
                {isLawyer ? (
                  <LawyerDecisionForm intakeId={intake.id} checkId={check?.id} disabled={!check} />
                ) : (
                  <p className="text-sm text-muted-foreground">Waiting for Atty. Batalla&apos;s final decision.</p>
                )}
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
