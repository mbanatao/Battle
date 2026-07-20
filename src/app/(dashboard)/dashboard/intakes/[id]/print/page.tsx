import { notFound } from 'next/navigation';
import { requireFirmContext } from '@/lib/auth/current-firm';
import { createClient } from '@/lib/supabase/server';

export default async function PrintPacketPage({ params }: { params: { id: string } }) {
  const context = await requireFirmContext();
  const supabase = await createClient();

  const { data: intake } = await supabase
    .from('intakes')
    .select(`
      *,
      inquiries(*),
      parties:intake_parties(*),
      referral_attributions(*)
    `)
    .eq('firm_id', context.firm.id)
    .eq('id', params.id)
    .single();

  if (!intake) notFound();

  const { data: check } = await supabase
    .from('conflict_checks')
    .select('*, candidates:conflict_candidates(*), requested_by_user:requested_by')
    .eq('firm_id', context.firm.id)
    .eq('intake_id', intake.id)
    .order('created_at', { ascending: false })
    .limit(1)
    .maybeSingle();

  const { data: recommendation } = await supabase
    .from('recommendations')
    .select('*, author:author_id')
    .eq('firm_id', context.firm.id)
    .eq('intake_id', intake.id)
    .maybeSingle();

  const { data: decision } = await supabase
    .from('conflict_decisions')
    .select('*, lawyer:lawyer_id')
    .eq('firm_id', context.firm.id)
    .eq('intake_id', intake.id)
    .maybeSingle();

  const { data: consultation } = await supabase
    .from('consultations')
    .select('*, lawyer:assigned_lawyer_id')
    .eq('firm_id', context.firm.id)
    .eq('intake_id', intake.id)
    .maybeSingle();

  const printTimestamp = new Date().toLocaleString();
  const versionDate = intake.updated_at ? new Date(intake.updated_at).toLocaleDateString() : new Date().toLocaleDateString();

  return (
    <div className="bg-white text-black min-h-screen p-8 print:p-0 font-sans max-w-4xl mx-auto border print:border-none shadow-sm print:shadow-none">
      {/* Identity Header */}
      <div className="border-b-2 border-black pb-4 mb-8 flex justify-between items-end">
        <div>
          <h1 className="text-2xl font-bold uppercase tracking-widest">Batalla & Associates</h1>
          <p className="text-sm font-semibold mt-1">INTAKE PACKET - CONFIDENTIAL</p>
        </div>
        <div className="text-right text-xs space-y-1">
          <p><span className="font-semibold">Public Ref:</span> {intake.inquiries?.public_reference || 'N/A'}</p>
          <p><span className="font-semibold">Internal Ref:</span> {intake.intake_reference}</p>
          <p><span className="font-semibold">Print Time:</span> {printTimestamp}</p>
          <p><span className="font-semibold">Version Date:</span> {versionDate}</p>
        </div>
      </div>

      {/* 1. Client & Inquiry Details */}
      <section className="mb-8">
        <h2 className="text-lg font-bold uppercase border-b border-gray-300 mb-4 pb-1">1. Prospect Details</h2>
        <div className="grid grid-cols-2 gap-4 text-sm">
          <div>
            <p className="font-semibold text-gray-600 uppercase text-xs">Primary Contact</p>
            <p className="font-medium text-base">{intake.inquiries?.full_name}</p>
            <p>{intake.inquiries?.email}</p>
          </div>
          <div>
            <p className="font-semibold text-gray-600 uppercase text-xs">Matter Subject</p>
            <p className="font-medium">{intake.inquiries?.subject}</p>
            <p className="text-gray-600">Current Status: {intake.status.replace('_', ' ').toUpperCase()}</p>
          </div>
        </div>
        <div className="mt-4">
          <p className="font-semibold text-gray-600 uppercase text-xs">Initial Message</p>
          <p className="whitespace-pre-wrap text-sm border p-3 bg-gray-50 mt-1">{intake.inquiries?.message}</p>
        </div>
      </section>

      {/* 2. Parties & Referral */}
      <section className="mb-8">
        <h2 className="text-lg font-bold uppercase border-b border-gray-300 mb-4 pb-1">2. Involved Parties & Provenance</h2>
        <table className="w-full text-sm text-left border-collapse">
          <thead>
            <tr className="bg-gray-100">
              <th className="border p-2 font-semibold">Name</th>
              <th className="border p-2 font-semibold">Role</th>
              <th className="border p-2 font-semibold">Adverse?</th>
            </tr>
          </thead>
          <tbody>
            {intake.parties && intake.parties.length > 0 ? (
              intake.parties.map((p: any) => (
                <tr key={p.id}>
                  <td className="border p-2">{p.display_name}</td>
                  <td className="border p-2">{p.role}</td>
                  <td className="border p-2 font-bold">{p.is_adverse ? 'YES' : 'NO'}</td>
                </tr>
              ))
            ) : (
              <tr><td colSpan={3} className="border p-2 text-center italic">No parties recorded</td></tr>
            )}
          </tbody>
        </table>
        {intake.referral_attributions && intake.referral_attributions.length > 0 && (
          <div className="mt-4 text-sm">
            <p className="font-semibold text-gray-600 uppercase text-xs">Referral Channel</p>
            <p>{intake.referral_attributions[0].channel} - {intake.referral_attributions[0].provenance}</p>
          </div>
        )}
      </section>

      {/* 3. Conflict Review & Decisions */}
      <section className="mb-8 print:break-inside-avoid">
        <h2 className="text-lg font-bold uppercase border-b border-gray-300 mb-4 pb-1">3. Conflict Review</h2>
        
        <div className="grid grid-cols-2 gap-6">
          {/* Recommendation */}
          <div>
            <p className="font-semibold text-gray-600 uppercase text-xs mb-2">Associate Recommendation</p>
            {recommendation ? (
              <div className="text-sm border p-3 bg-gray-50">
                <p className="mb-2"><span className="font-semibold">Author:</span> {recommendation.author || 'Dan (Senior Associate)'}</p>
                <p className="mb-2"><span className="font-semibold">Status:</span> {recommendation.status.toUpperCase()}</p>
                <p className="whitespace-pre-wrap">{recommendation.content}</p>
              </div>
            ) : (
              <p className="text-sm italic text-gray-500">No recommendation provided.</p>
            )}
          </div>

          {/* Final Decision */}
          <div>
            <p className="font-semibold text-gray-600 uppercase text-xs mb-2">Final Lawyer Decision</p>
            {decision ? (
              <div className="text-sm border p-3 bg-gray-50">
                <p className="mb-2"><span className="font-semibold">Reviewer:</span> {decision.lawyer || 'Managing Partner'}</p>
                <p className="mb-2 font-bold text-base uppercase">
                  Decision: {decision.disposition === 'clear' ? 'CLEARED' : decision.disposition === 'block' ? 'BLOCKED' : 'REQUEST INFO'}
                </p>
                {decision.conditions && (
                  <div>
                    <span className="font-semibold">Reasoning:</span>
                    <p className="whitespace-pre-wrap mt-1">{decision.conditions}</p>
                  </div>
                )}
              </div>
            ) : (
              <p className="text-sm italic text-gray-500 text-red-600 font-semibold">PENDING FINAL DECISION</p>
            )}
          </div>
        </div>
      </section>

      {/* 4. Consultation & Instructions */}
      <section className="mb-8 print:break-inside-avoid">
        <h2 className="text-lg font-bold uppercase border-b border-gray-300 mb-4 pb-1">4. Consultation Schedule</h2>
        {consultation ? (
          <div className="text-sm border p-4 bg-gray-50">
            <div className="grid grid-cols-2 gap-4 mb-4">
              <div>
                <p className="font-semibold text-gray-600 uppercase text-xs">Date & Time</p>
                <p className="text-lg font-medium">{new Date(consultation.scheduled_start).toLocaleString()}</p>
              </div>
              <div>
                <p className="font-semibold text-gray-600 uppercase text-xs">Assigned To</p>
                <p className="text-lg font-medium">{consultation.lawyer || consultation.assigned_lawyer_id}</p>
              </div>
              <div>
                <p className="font-semibold text-gray-600 uppercase text-xs">Location</p>
                <p>{consultation.location}</p>
              </div>
              <div>
                <p className="font-semibold text-gray-600 uppercase text-xs">Duration</p>
                <p>{consultation.duration_minutes} minutes</p>
              </div>
            </div>
          </div>
        ) : (
          <p className="text-sm italic text-gray-500">Not scheduled yet.</p>
        )}

        <div className="mt-8 border-t-2 border-black pt-4">
          <h3 className="font-bold uppercase mb-2">Instructions for Client</h3>
          <p className="text-sm mb-2">Please bring the following to your consultation:</p>
          <ul className="list-disc pl-5 text-sm space-y-1">
            <li>Any valid government-issued ID for identity verification.</li>
            <li>Originals or printed copies of all documents related to the matter (contracts, letters, court orders).</li>
            <li>A timeline or summary of events, if possible.</li>
            <li>This printed packet (if provided to you by the office).</li>
          </ul>
          <p className="text-xs text-gray-500 mt-4 italic">Note: Providing this packet and meeting for a consultation does not create an attorney-client relationship until an engagement contract is signed.</p>
        </div>
      </section>

      <div className="mt-12 text-center print:hidden">
        <button 
          onClick={() => window.print()} 
          className="bg-black text-white px-6 py-2 font-medium uppercase tracking-widest text-sm"
        >
          Print Packet
        </button>
      </div>

      <style dangerouslySetInnerHTML={{__html: `
        @media print {
          body { -webkit-print-color-adjust: exact; }
          @page { margin: 0.5in; }
        }
      `}} />
    </div>
  );
}
