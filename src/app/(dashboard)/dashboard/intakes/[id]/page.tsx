import { notFound } from 'next/navigation';
import { requireFirmContext } from '@/lib/auth/current-firm';
import { createClient } from '@/lib/supabase/server';
import { PageHeader } from '@/components/dashboard/PageHeader';
import { AddPartyForm } from './AddPartyForm';
import { SubmitConflictReviewButton } from './SubmitConflictReviewButton';
import { AddReferralForm } from './AddReferralForm';

export default async function IntakeDetailPage({ params }: { params: { id: string } }) {
  const context = await requireFirmContext();
  const supabase = await createClient();

  // Load intake
  const { data: intake, error: intakeError } = await supabase
    .from('intakes')
    .select(`
      *,
      inquiry:inquiries(
        full_name, email, phone, preferred_contact, subject, message, created_at, status
      )
    `)
    .eq('firm_id', context.firm.id)
    .eq('id', params.id)
    .single();

  if (intakeError || !intake) {
    notFound();
  }

  // Load parties
  const { data: parties } = await supabase
    .from('intake_parties')
    .select(`
      id,
      proposed_role,
      is_adverse,
      contact:contacts(
        id, contact_type, display_name
      )
    `)
    .eq('firm_id', context.firm.id)
    .eq('intake_id', params.id)
    .order('created_at', { ascending: true });

  // Load referrals
  const { data: referrals } = await supabase
    .from('referral_attributions')
    .select(`
      id, channel, provenance,
      referred_by:contacts!referred_by_contact_id(id, display_name)
    `)
    .eq('firm_id', context.firm.id)
    .eq('intake_id', params.id);

  const inquiry = Array.isArray(intake.inquiry) ? intake.inquiry[0] : intake.inquiry;

  return (
    <div className="space-y-8">
      <PageHeader
        eyebrow="Intake Detail"
        title={`Intake ${intake.intake_reference}`}
        description="Review the submission, add all involved parties (including adverse parties), and capture the referral source before conflict check."
      />

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* Left Column: Original Inquiry */}
        <div className="space-y-6">
          <div className="rounded-lg border border-border bg-card p-6 shadow-sm">
            <h3 className="mb-4 text-lg font-semibold">Original Submission</h3>
            {inquiry ? (
              <dl className="space-y-4 text-sm">
                <div>
                  <dt className="text-muted-foreground">Name</dt>
                  <dd className="font-medium">{inquiry.full_name}</dd>
                </div>
                <div>
                  <dt className="text-muted-foreground">Contact</dt>
                  <dd>{inquiry.email} {inquiry.phone && `| ${inquiry.phone}`}</dd>
                </div>
                <div>
                  <dt className="text-muted-foreground">Subject</dt>
                  <dd>{inquiry.subject}</dd>
                </div>
                <div>
                  <dt className="text-muted-foreground">Message</dt>
                  <dd className="whitespace-pre-wrap rounded-md bg-muted/50 p-3 mt-1">{inquiry.message}</dd>
                </div>
              </dl>
            ) : (
              <p className="text-sm text-muted-foreground">No linked inquiry found (manual intake).</p>
            )}
          </div>
        </div>

        {/* Right Column: Parties, Referral, Action */}
        <div className="space-y-6">
          {/* Parties */}
          <div className="rounded-lg border border-border bg-card p-6 shadow-sm">
            <h3 className="mb-4 text-lg font-semibold">Involved Parties</h3>
            <ul className="mb-4 divide-y divide-border rounded-md border border-border">
              {parties && parties.length > 0 ? parties.map((p: any) => (
                <li key={p.id} className="flex items-center justify-between p-3 text-sm">
                  <div>
                    <span className="font-medium">{p.contact?.display_name || 'Unknown'}</span>
                    <span className="ml-2 text-muted-foreground">as {p.proposed_role}</span>
                  </div>
                  {p.is_adverse && (
                    <span className="rounded bg-destructive/10 px-2 py-0.5 text-xs font-medium text-destructive">Adverse</span>
                  )}
                </li>
              )) : (
                <li className="p-3 text-sm text-muted-foreground text-center">No parties added yet.</li>
              )}
            </ul>
            {intake.status === 'pending' && <AddPartyForm intakeId={intake.id} />}
          </div>

          {/* Referrals */}
          <div className="rounded-lg border border-border bg-card p-6 shadow-sm">
            <h3 className="mb-4 text-lg font-semibold">Referral Source</h3>
            {referrals && referrals.length > 0 ? (
              <ul className="mb-4 space-y-2">
                {referrals.map((ref: any) => (
                  <li key={ref.id} className="text-sm">
                    <span className="font-medium capitalize">{ref.channel.replace('_', ' ')}</span>
                    {ref.referred_by && <span className="ml-1">via {ref.referred_by.display_name}</span>}
                    {ref.provenance && <p className="mt-1 text-muted-foreground">Note: {ref.provenance}</p>}
                  </li>
                ))}
              </ul>
            ) : (
              intake.status === 'pending' ? <AddReferralForm intakeId={intake.id} /> : <p className="text-sm text-muted-foreground">No referral recorded.</p>
            )}
          </div>

          {/* Action */}
          {intake.status === 'pending' && (
            <div className="pt-4 border-t border-border">
              <SubmitConflictReviewButton intakeId={intake.id} disabled={!parties || parties.length === 0} />
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
