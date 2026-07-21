import { notFound } from 'next/navigation';
import { PageHeader } from '@/components/dashboard/PageHeader';
import { requireFirmContext } from '@/lib/auth/current-firm';
import { createClient } from '@/lib/supabase/server';
import { AddPartyForm } from './AddPartyForm';
import { AddReferralForm } from './AddReferralForm';
import { SubmitConflictReviewButton } from './SubmitConflictReviewButton';

type ContactSummary = {
  id: string;
  contact_type: string;
  display_name: string | null;
};

type RawIntakeParty = {
  id: string;
  proposed_role: string;
  is_adverse: boolean;
  contact: ContactSummary[] | null;
};

type IntakeParty = Omit<RawIntakeParty, 'contact'> & {
  contact: ContactSummary | null;
};

type ReferrerSummary = {
  id: string;
  display_name: string | null;
};

type RawReferralAttribution = {
  id: string;
  channel: string;
  provenance: string | null;
  referred_by: ReferrerSummary[] | null;
};

type ReferralAttribution = Omit<RawReferralAttribution, 'referred_by'> & {
  referred_by: ReferrerSummary | null;
};

export default async function IntakeDetailPage({ params }: { params: { id: string } }) {
  const context = await requireFirmContext();
  const supabase = await createClient();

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

  const { data: partiesData } = await supabase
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

  const { data: referralsData } = await supabase
    .from('referral_attributions')
    .select(`
      id, channel, provenance,
      referred_by:contacts!referred_by_contact_id(id, display_name)
    `)
    .eq('firm_id', context.firm.id)
    .eq('intake_id', params.id);

  const inquiry = Array.isArray(intake.inquiry) ? intake.inquiry[0] : intake.inquiry;
  const rawParties = (partiesData ?? []) as RawIntakeParty[];
  const parties: IntakeParty[] = rawParties.map((party) => ({
    ...party,
    contact: party.contact?.[0] ?? null,
  }));
  const rawReferrals = (referralsData ?? []) as RawReferralAttribution[];
  const referrals: ReferralAttribution[] = rawReferrals.map((referral) => ({
    ...referral,
    referred_by: referral.referred_by?.[0] ?? null,
  }));

  return (
    <div className="space-y-8">
      <PageHeader
        eyebrow="Intake Detail"
        title={`Intake ${intake.intake_reference}`}
        description="Review the submission, add all involved parties (including adverse parties), and capture the referral source before conflict check."
      />

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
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
                  <dd className="mt-1 whitespace-pre-wrap rounded-md bg-muted/50 p-3">{inquiry.message}</dd>
                </div>
              </dl>
            ) : (
              <p className="text-sm text-muted-foreground">No linked inquiry found (manual intake).</p>
            )}
          </div>
        </div>

        <div className="space-y-6">
          <div className="rounded-lg border border-border bg-card p-6 shadow-sm">
            <h3 className="mb-4 text-lg font-semibold">Involved Parties</h3>
            <ul className="mb-4 divide-y divide-border rounded-md border border-border">
              {parties.length > 0 ? parties.map((party) => (
                <li key={party.id} className="flex items-center justify-between p-3 text-sm">
                  <div>
                    <span className="font-medium">{party.contact?.display_name || 'Unknown'}</span>
                    <span className="ml-2 text-muted-foreground">as {party.proposed_role}</span>
                  </div>
                  {party.is_adverse && (
                    <span className="rounded bg-destructive/10 px-2 py-0.5 text-xs font-medium text-destructive">Adverse</span>
                  )}
                </li>
              )) : (
                <li className="p-3 text-center text-sm text-muted-foreground">No parties added yet.</li>
              )}
            </ul>
            {intake.status === 'pending' && <AddPartyForm intakeId={intake.id} />}
          </div>

          <div className="rounded-lg border border-border bg-card p-6 shadow-sm">
            <h3 className="mb-4 text-lg font-semibold">Referral Source</h3>
            {referrals.length > 0 ? (
              <ul className="mb-4 space-y-2">
                {referrals.map((referral) => (
                  <li key={referral.id} className="text-sm">
                    <span className="font-medium capitalize">{referral.channel.replace('_', ' ')}</span>
                    {referral.referred_by && <span className="ml-1">via {referral.referred_by.display_name}</span>}
                    {referral.provenance && <p className="mt-1 text-muted-foreground">Note: {referral.provenance}</p>}
                  </li>
                ))}
              </ul>
            ) : intake.status === 'pending' ? (
              <AddReferralForm intakeId={intake.id} />
            ) : (
              <p className="text-sm text-muted-foreground">No referral recorded.</p>
            )}
          </div>

          {intake.status === 'pending' && (
            <div className="border-t border-border pt-4">
              <SubmitConflictReviewButton intakeId={intake.id} disabled={parties.length === 0} />
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
