import { notFound } from 'next/navigation';
import { requireFirmContext } from '@/lib/auth/current-firm';
import { createClient } from '@/lib/supabase/server';
import { FIRM_ADDRESS_ONE_LINE, FIRM_IDENTITY } from '@/lib/firm/identity';
import {
  INTAKE_STATUS_LABELS,
  type IntakeStatus,
} from '@/lib/validation/intake';
import { RECOMMENDATION_STATUS_LABELS, type RecommendationStatus } from '@/lib/validation/recommendation';
import { PrintPacketButton } from './PrintPacketButton';

type Inquiry = {
  full_name: string;
  email: string | null;
  phone: string | null;
  subject: string;
  message: string;
  created_at: string;
  public_reference: string | null;
};

type PrintableParty = {
  id: string;
  proposed_role: string;
  is_adverse: boolean;
  contact: { display_name: string | null } | null;
};

type RawPrintableParty = Omit<PrintableParty, 'contact'> & {
  contact: { display_name: string | null } | { display_name: string | null }[] | null;
};

type PrintableIntake = {
  intake_reference: string;
  status: string;
  created_at: string;
  owner_id: string | null;
  created_by: string | null;
  inquiry: Inquiry | Inquiry[] | null;
  parties: RawPrintableParty[] | null;
};

const CONFIDENTIALITY_LABEL = 'CONFIDENTIAL — Attorney-Client Privileged / Attorney Work Product';

// Who the packet is waiting on next, derived from the enforced intake state
// machine so the paper packet and the digital record agree on the next owner.
const NEXT_OWNER_BY_STATUS: Record<IntakeStatus, string> = {
  pending: 'Secretary / Intake — capture parties and submit for conflict review',
  conflict_review: 'Assigned lawyer — record the final conflict decision',
  cleared: 'Secretary — schedule the consultation',
  rejected: 'Closed — intake blocked, no further action',
  consultation_scheduled: 'Assigned lawyer — conduct the consultation',
  converted: 'Matter opened — handled in the matter workspace',
};

function firstRelated<T>(value: T | T[] | null | undefined): T | null {
  if (Array.isArray(value)) return value[0] ?? null;
  return value ?? null;
}

function escapeCssString(value: string): string {
  return value
    .replaceAll('\\', '\\\\')
    .replaceAll('"', '\\"')
    .replaceAll('\r', ' ')
    .replaceAll('\n', ' ');
}

export default async function IntakePrintPacketPage({ params }: { params: { id: string } }) {
  const context = await requireFirmContext();
  const supabase = await createClient();

  const { data: intakeData } = await supabase
    .from('intakes')
    .select(`
      intake_reference,
      status,
      created_at,
      owner_id,
      created_by,
      inquiry:inquiries(full_name, email, phone, subject, message, created_at, public_reference),
      parties:intake_parties(
        id,
        proposed_role,
        is_adverse,
        contact:contacts(display_name)
      )
    `)
    .eq('firm_id', context.firm.id)
    .eq('id', params.id)
    .single();

  if (!intakeData) notFound();

  const intake = intakeData as unknown as PrintableIntake;
  const inquiry = firstRelated(intake.inquiry);
  const parties: PrintableParty[] = (intake.parties ?? []).map((party) => ({
    id: party.id,
    proposed_role: party.proposed_role,
    is_adverse: party.is_adverse,
    contact: firstRelated(party.contact),
  }));

  const { data: recommendation } = await supabase
    .from('recommendations')
    .select('content, status, created_at, author_id')
    .eq('firm_id', context.firm.id)
    .eq('intake_id', params.id)
    .maybeSingle();

  const { data: decision } = await supabase
    .from('conflict_decisions')
    .select('disposition, conditions, created_at, lawyer_id')
    .eq('firm_id', context.firm.id)
    .eq('intake_id', params.id)
    .order('created_at', { ascending: false })
    .limit(1)
    .maybeSingle();

  const { data: consultation } = await supabase
    .from('consultations')
    .select('scheduled_start, duration_minutes, location, status')
    .eq('firm_id', context.firm.id)
    .eq('intake_id', params.id)
    .maybeSingle();

  // Resolve staff display names the same way the team screen does — from the
  // accepted office invitation — rather than from the self-only profiles table.
  const { data: invitations } = await supabase
    .from('firm_invitations')
    .select('accepted_by, display_name, email')
    .eq('firm_id', context.firm.id)
    .not('accepted_by', 'is', null);

  const nameByUserId = new Map<string, string>();
  for (const invite of invitations ?? []) {
    if (invite.accepted_by) {
      nameByUserId.set(invite.accepted_by, invite.display_name || invite.email || '');
    }
  }

  function nameFor(userId: string | null | undefined): string {
    if (!userId) return 'Not recorded';
    if (userId === context.userId) {
      return context.profile.display_name || context.userEmail || `Office user ${userId.slice(0, 8)}`;
    }
    const resolved = nameByUserId.get(userId);
    return resolved && resolved.length > 0 ? resolved : `Office user ${userId.slice(0, 8)}`;
  }

  const intakeStatus = intake.status as IntakeStatus;
  const statusLabel = INTAKE_STATUS_LABELS[intakeStatus] ?? intake.status.replaceAll('_', ' ');
  const nextOwner = NEXT_OWNER_BY_STATUS[intakeStatus] ?? 'See matter workspace';
  const preparer = nameFor(intake.created_by);
  const owner = nameFor(intake.owner_id);
  const clientName = inquiry?.full_name ?? parties[0]?.contact?.display_name ?? 'Not recorded';
  const publicReference = inquiry?.public_reference ?? 'Not linked to a public inquiry';
  const recommendationAuthor = recommendation ? nameFor(recommendation.author_id) : null;
  const recommendationStatusLabel = recommendation
    ? RECOMMENDATION_STATUS_LABELS[recommendation.status as RecommendationStatus] ?? recommendation.status
    : null;
  const decisionMaker = decision ? nameFor(decision.lawyer_id) : null;
  const printedAt = new Date();
  const runningFooterIdentity = escapeCssString(`${intake.intake_reference} · CONFIDENTIAL`);

  return (
    <main className="packet mx-auto max-w-4xl bg-white p-8 text-black print:max-w-none print:p-0">
      <style>{`
        @media print {
          @page {
            size: A4;
            margin: 1.6cm 1.6cm 2.1cm;

            @bottom-left {
              content: "${runningFooterIdentity}";
              border-top: 0.5pt solid #000;
              padding-top: 2mm;
              font-family: Arial, sans-serif;
              font-size: 8pt;
            }

            @bottom-right {
              content: "Page " counter(page) " of " counter(pages);
              border-top: 0.5pt solid #000;
              padding-top: 2mm;
              font-family: Arial, sans-serif;
              font-size: 8pt;
            }
          }

          .packet-section { break-inside: avoid; }
        }
      `}</style>

      <div className="mb-6 flex justify-end print:hidden">
        <PrintPacketButton />
      </div>

      <header className="border-b-2 border-black pb-4 text-center">
        <h1 className="text-2xl font-bold">{FIRM_IDENTITY.officialName}</h1>
        <p className="text-xs">{FIRM_ADDRESS_ONE_LINE}</p>
        <h2 className="mt-4 text-xl font-semibold">Intake and Conflict Review Packet</h2>
        <p className="mt-1 text-xs font-semibold uppercase tracking-wide text-red-700">{CONFIDENTIALITY_LABEL}</p>
      </header>

      {/* Required Phase 1A packet identity */}
      <section className="packet-section mt-6 grid grid-cols-2 gap-x-6 gap-y-2 border-b pb-4 text-sm">
        <div><span className="font-semibold">Internal Intake Reference:</span> {intake.intake_reference}</div>
        <div><span className="font-semibold">Public Reference:</span> {publicReference}</div>
        <div><span className="font-semibold">Client / Prospect:</span> {clientName}</div>
        <div><span className="font-semibold">Current Status:</span> {statusLabel}</div>
        <div className="col-span-2"><span className="font-semibold">Next Owner:</span> {nextOwner}</div>
        <div><span className="font-semibold">Prepared by:</span> {preparer}</div>
        <div><span className="font-semibold">Intake Owner / Reviewer:</span> {owner}</div>
        <div>
          <span className="font-semibold">Recommendation by:</span>{' '}
          {recommendationAuthor ? `${recommendationAuthor} (${recommendationStatusLabel})` : 'No recommendation recorded'}
        </div>
        <div><span className="font-semibold">Authorized Final Decision-Maker:</span> {decisionMaker ?? 'Pending — lawyer decision not yet recorded'}</div>
        <div><span className="font-semibold">Intake Created:</span> {new Date(intake.created_at).toLocaleString()}</div>
        <div><span className="font-semibold">Version / Printed:</span> {printedAt.toLocaleString()}</div>
      </section>

      <section className="packet-section mt-6">
        <h3 className="border-b border-black pb-1 text-lg font-semibold">1. Prospective Client Submission</h3>
        {inquiry ? (
          <dl className="mt-3 grid grid-cols-2 gap-3 text-sm">
            <div><dt className="font-semibold">Name</dt><dd>{inquiry.full_name}</dd></div>
            <div><dt className="font-semibold">Submitted</dt><dd>{new Date(inquiry.created_at).toLocaleString()}</dd></div>
            <div><dt className="font-semibold">Email</dt><dd>{inquiry.email || 'Not provided'}</dd></div>
            <div><dt className="font-semibold">Phone</dt><dd>{inquiry.phone || 'Not provided'}</dd></div>
            <div className="col-span-2"><dt className="font-semibold">Subject</dt><dd>{inquiry.subject}</dd></div>
            <div className="col-span-2"><dt className="font-semibold">Message</dt><dd className="mt-1 whitespace-pre-wrap border p-3">{inquiry.message}</dd></div>
          </dl>
        ) : (
          <p className="mt-3 text-sm">This intake was created without a linked public inquiry.</p>
        )}
      </section>

      <section className="packet-section mt-6">
        <h3 className="border-b border-black pb-1 text-lg font-semibold">2. Parties for Conflict Search</h3>
        {parties.length === 0 ? (
          <p className="mt-3 text-sm">No parties recorded.</p>
        ) : (
          <table className="mt-3 w-full border-collapse text-sm">
            <thead><tr><th className="border p-2 text-left">Name</th><th className="border p-2 text-left">Proposed Role</th><th className="border p-2 text-left">Adverse</th></tr></thead>
            <tbody>
              {parties.map((party) => (
                <tr key={party.id}>
                  <td className="border p-2">{party.contact?.display_name || 'Unnamed contact'}</td>
                  <td className="border p-2">{party.proposed_role}</td>
                  <td className="border p-2">{party.is_adverse ? 'Yes' : 'No'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </section>

      <section className="packet-section mt-6">
        <h3 className="border-b border-black pb-1 text-lg font-semibold">3. Associate Recommendation</h3>
        {recommendation ? (
          <div className="mt-3 text-sm">
            <p><span className="font-semibold">Prepared by:</span> {recommendationAuthor}</p>
            <p><span className="font-semibold">Status:</span> {recommendationStatusLabel}</p>
            <p className="mt-2 whitespace-pre-wrap border p-3">{recommendation.content}</p>
            <p className="mt-2 text-xs italic">A recommendation is advisory only and does not satisfy the final conflict decision.</p>
          </div>
        ) : <p className="mt-3 text-sm">No recommendation recorded.</p>}
      </section>

      <section className="packet-section mt-6">
        <h3 className="border-b border-black pb-1 text-lg font-semibold">4. Final Conflict Decision</h3>
        {decision ? (
          <div className="mt-3 text-sm">
            <p><span className="font-semibold">Decision:</span> {decision.disposition.replaceAll('_', ' ')}</p>
            <p><span className="font-semibold">Authorized decision-maker:</span> {decisionMaker}</p>
            <p><span className="font-semibold">Recorded:</span> {new Date(decision.created_at).toLocaleString()}</p>
            <p className="mt-2"><span className="font-semibold">Written reason or conditions:</span></p>
            <p className="mt-1 min-h-20 whitespace-pre-wrap border p-3">{decision.conditions || 'None recorded.'}</p>
          </div>
        ) : <div className="mt-3 min-h-24 border p-3 text-sm">Final lawyer decision pending.</div>}
      </section>

      <section className="packet-section mt-6">
        <h3 className="border-b border-black pb-1 text-lg font-semibold">5. Consultation Schedule</h3>
        {consultation ? (
          <dl className="mt-3 grid grid-cols-2 gap-3 text-sm">
            <div><dt className="font-semibold">Date and Time</dt><dd>{new Date(consultation.scheduled_start).toLocaleString()}</dd></div>
            <div><dt className="font-semibold">Duration</dt><dd>{consultation.duration_minutes} minutes</dd></div>
            <div><dt className="font-semibold">Location</dt><dd>{consultation.location}</dd></div>
            <div><dt className="font-semibold">Status</dt><dd>{consultation.status.replaceAll('_', ' ')}</dd></div>
          </dl>
        ) : <div className="mt-3 min-h-20 border p-3 text-sm">Consultation not yet scheduled.</div>}
      </section>

      <footer className="mt-10 grid grid-cols-2 gap-12 text-sm">
        <div className="border-t border-black pt-2">Prepared / Reviewed by: {preparer}</div>
        <div className="border-t border-black pt-2">Authorized Lawyer: {decisionMaker ?? '__________________'}</div>
      </footer>
    </main>
  );
}
