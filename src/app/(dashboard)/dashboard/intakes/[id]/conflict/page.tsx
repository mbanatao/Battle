import { notFound } from 'next/navigation';
import { requireFirmContext } from '@/lib/auth/current-firm';
import { createClient } from '@/lib/supabase/server';
import { PageHeader } from '@/components/dashboard/PageHeader';
import { ExecuteSearchButton } from './ExecuteSearchButton';
import { RecommendationForm } from './RecommendationForm';
import { LawyerDecisionForm } from './LawyerDecisionForm';

export default async function ConflictReviewPage({ params }: { params: { id: string } }) {
  const context = await requireFirmContext();
  const supabase = await createClient();
  const role = context.membership.role;
  const isLawyer = ['firm_admin', 'managing_partner', 'partner'].includes(role);
  const isAssociate = ['associate'].includes(role) || isLawyer;

  const { data: intake } = await supabase
    .from('intakes')
    .select('*, parties:intake_parties(*)')
    .eq('firm_id', context.firm.id)
    .eq('id', params.id)
    .single();

  if (!intake) notFound();

  // Load conflict check
  const { data: check } = await supabase
    .from('conflict_checks')
    .select('*, candidates:conflict_candidates(*)')
    .eq('firm_id', context.firm.id)
    .eq('intake_id', intake.id)
    .order('created_at', { ascending: false })
    .limit(1)
    .single();

  // Load recommendation
  const { data: recommendation } = await supabase
    .from('recommendations')
    .select('*')
    .eq('firm_id', context.firm.id)
    .eq('intake_id', intake.id)
    .maybeSingle();

  // Load decision
  const { data: decision } = await supabase
    .from('conflict_decisions')
    .select('*')
    .eq('firm_id', context.firm.id)
    .eq('intake_id', intake.id)
    .maybeSingle();

  return (
    <div className="space-y-8">
      <PageHeader
        eyebrow="Conflict Review"
        title={`Review for ${intake.intake_reference}`}
        description="Run historical matching, prepare the recommendation, and record the final lawyer decision."
      />

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div className="space-y-6">
          {/* Candidates */}
          <div className="rounded-lg border border-border bg-card p-6 shadow-sm">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-semibold">Conflict Candidates</h3>
              {(!check || check.status !== 'completed') && (
                <ExecuteSearchButton intakeId={intake.id} />
              )}
            </div>
            
            {check && check.candidates ? (
              check.candidates.length > 0 ? (
                <ul className="divide-y divide-border">
                  {check.candidates.map((c: any) => (
                    <li key={c.id} className="py-3 text-sm">
                      <p className="font-medium text-destructive">Possible Match (Score: {c.score})</p>
                      <p className="text-muted-foreground">{c.match_reasons}</p>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="text-sm text-emerald-600 font-medium">No direct historical conflicts found.</p>
              )
            ) : (
              <p className="text-sm text-muted-foreground">Search not run yet.</p>
            )}
          </div>

          {/* Recommendation */}
          <div className="rounded-lg border border-border bg-card p-6 shadow-sm">
            <h3 className="mb-4 text-lg font-semibold">Dan's Recommendation</h3>
            {recommendation && recommendation.status !== 'draft' ? (
              <div className="space-y-2 text-sm">
                <span className="inline-block rounded-full bg-blue-100 px-2 py-1 text-xs font-medium text-blue-800 capitalize">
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
          {/* Lawyer Decision */}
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
            ) : (
              isLawyer ? (
                <LawyerDecisionForm intakeId={intake.id} checkId={check?.id} disabled={!check} />
              ) : (
                <p className="text-sm text-muted-foreground">Waiting for Atty. Batalla's final decision.</p>
              )
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
