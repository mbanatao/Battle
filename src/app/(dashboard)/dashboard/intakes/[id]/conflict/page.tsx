import { notFound } from 'next/navigation';
import { PageHeader } from '@/components/dashboard/PageHeader';
import { requireFirmContext } from '@/lib/auth/current-firm';
import { createClient } from '@/lib/supabase/server';
import { ExecuteSearchButton } from './ExecuteSearchButton';
import { LawyerDecisionForm } from './LawyerDecisionForm';
import { RecommendationForm } from './RecommendationForm';

type ConflictCandidate = {
  id: string;
  score: number | string | null;
  match_reasons: string | null;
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

  const { data: decision } = await supabase
    .from('conflict_decisions')
    .select('*')
    .eq('firm_id', context.firm.id)
    .eq('intake_id', intake.id)
    .maybeSingle();

  const candidates = (check?.candidates ?? []) as ConflictCandidate[];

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
            {recommendation && recommendation.status !== 'draft' ? (
              <div className="space-y-2 text-sm">
                <span className="inline-block rounded-full bg-blue-100 px-2 py-1 text-xs font-medium capitalize text-blue-800">
                  {recommendation.status.replace('_', ' ')}
                </span>
                <p className="whitespace-pre-wrap rounded bg-muted/50 p-3">{recommendation.content}</p>
              </div>
            ) : null}

            {isAssociate && !decision && (
              <RecommendationForm
                intakeId={intake.id}
                initialContent={recommendation?.content || ''}
                initialStatus={recommendation?.status || 'draft'}
              />
            )}
            {!isAssociate && !recommendation && (
              <p className="text-sm text-muted-foreground">No recommendation provided.</p>
            )}
          </div>
        </div>

        <div className="space-y-6">
          <div className="rounded-lg border border-border bg-card p-6 shadow-sm">
            <h3 className="mb-4 text-lg font-semibold">Final Decision</h3>
            {decision ? (
              <div className="space-y-2 text-sm">
                <span className={`inline-block rounded-full px-2 py-1 text-xs font-medium capitalize ${decision.disposition === 'clear' ? 'bg-emerald-100 text-emerald-800' : 'bg-destructive/10 text-destructive'}`}>
                  {decision.disposition.replace('_', ' ')}
                </span>
                {decision.conditions && (
                  <p className="whitespace-pre-wrap rounded bg-muted/50 p-3">{decision.conditions}</p>
                )}
              </div>
            ) : isLawyer ? (
              <LawyerDecisionForm intakeId={intake.id} checkId={check?.id} disabled={!check} />
            ) : (
              <p className="text-sm text-muted-foreground">Waiting for Atty. Batalla&apos;s final decision.</p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
