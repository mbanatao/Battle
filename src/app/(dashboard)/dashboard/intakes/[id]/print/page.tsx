import { notFound } from 'next/navigation';
import { requireFirmContext } from '@/lib/auth/current-firm';
import { createClient } from '@/lib/supabase/server';
import { PrintPacketButton } from './PrintPacketButton';

type Inquiry = {
  full_name: string;
  email: string | null;
  phone: string | null;
  subject: string;
  message: string;
  created_at: string;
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
  inquiry: Inquiry | Inquiry[] | null;
  parties: RawPrintableParty[] | null;
};

function firstRelated<T>(value: T | T[] | null | undefined): T | null {
  if (Array.isArray(value)) return value[0] ?? null;
  return value ?? null;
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
      inquiry:inquiries(full_name, email, phone, subject, message, created_at),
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
    .select('content, status, created_at')
    .eq('firm_id', context.firm.id)
    .eq('intake_id', params.id)
    .maybeSingle();

  const { data: decision } = await supabase
    .from('conflict_decisions')
    .select('disposition, conditions, created_at')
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

  return (
    <main className="mx-auto max-w-4xl bg-white p-8 text-black print:max-w-none print:p-0">
      <div className="mb-6 flex justify-end print:hidden">
        <PrintPacketButton />
      </div>

      <header className="border-b-2 border-black pb-4 text-center">
        <h1 className="text-2xl font-bold">Batalla & Associates</h1>
        <p className="text-sm">Law & Business Offices</p>
        <h2 className="mt-4 text-xl font-semibold">Intake and Conflict Review Packet</h2>
      </header>

      <section className="mt-6 grid grid-cols-2 gap-4 border-b pb-4 text-sm">
        <div><span className="font-semibold">Intake Reference:</span> {intake.intake_reference}</div>
        <div><span className="font-semibold">Status:</span> {intake.status.replaceAll('_', ' ')}</div>
        <div><span className="font-semibold">Created:</span> {new Date(intake.created_at).toLocaleString()}</div>
        <div><span className="font-semibold">Printed:</span> {new Date().toLocaleString()}</div>
      </section>

      <section className="mt-6">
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

      <section className="mt-6">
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

      <section className="mt-6">
        <h3 className="border-b border-black pb-1 text-lg font-semibold">3. Associate Recommendation</h3>
        {recommendation ? (
          <div className="mt-3 text-sm">
            <p><span className="font-semibold">Status:</span> {recommendation.status.replaceAll('_', ' ')}</p>
            <p className="mt-2 whitespace-pre-wrap border p-3">{recommendation.content}</p>
          </div>
        ) : <p className="mt-3 text-sm">No recommendation recorded.</p>}
      </section>

      <section className="mt-6">
        <h3 className="border-b border-black pb-1 text-lg font-semibold">4. Final Conflict Decision</h3>
        {decision ? (
          <div className="mt-3 text-sm">
            <p><span className="font-semibold">Disposition:</span> {decision.disposition.replaceAll('_', ' ')}</p>
            <p className="mt-2"><span className="font-semibold">Written reason or conditions:</span></p>
            <p className="mt-1 min-h-20 whitespace-pre-wrap border p-3">{decision.conditions || 'None recorded.'}</p>
          </div>
        ) : <div className="mt-3 min-h-24 border p-3 text-sm">Final lawyer decision pending.</div>}
      </section>

      <section className="mt-6">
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
        <div className="border-t border-black pt-2">Prepared / Reviewed by</div>
        <div className="border-t border-black pt-2">Authorized Lawyer</div>
      </footer>
    </main>
  );
}
