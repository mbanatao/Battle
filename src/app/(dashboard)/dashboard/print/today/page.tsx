import { requireFirmContext } from '@/lib/auth/current-firm';
import { fetchDecisionQueue } from '@/lib/dashboard/decision-queue-data';
import { formatWaited } from '@/lib/dashboard/decision-queue';
import { RECOMMENDATION_STATUS_LABELS } from '@/lib/validation/recommendation';
import { PacketDocument, PacketSection } from '@/components/print/PacketDocument';

export const metadata = { title: "Today's Decision Packet" };

const URGENCY_LABEL = { urgent: 'Urgent', high: 'High', standard: 'Standard' } as const;

/**
 * Today's Decision Packet: a printable, deterministic summary of every intake
 * awaiting Atty. Batalla's conflict decision, using the shared packet chrome.
 */
export default async function TodaysDecisionPacketPage() {
  const context = await requireFirmContext();
  const decisions = await fetchDecisionQueue(context.firm.id);
  const preparer = context.profile.display_name || context.userEmail || 'Office user';

  return (
    <PacketDocument
      title="Today's Decision Packet"
      runningFooterIdentity={`${context.firm.name} · Decisions`}
      recordIdentity={[
        { label: 'Office', value: context.firm.name },
        { label: 'Items waiting', value: String(decisions.length) },
        { label: 'Ordering', value: 'Urgency, then longest wait' },
        { label: 'Prepared for', value: 'Atty. Batalla' },
      ]}
      reviewer="Atty. Batalla"
      decisionMaker="Atty. Batalla"
      preparer={preparer}
    >
      <PacketSection index={1} heading="Decisions waiting">
        {decisions.length === 0 ? (
          <p>No intake is waiting for a conflict decision at print time.</p>
        ) : (
          <table className="w-full border-collapse text-sm">
            <thead>
              <tr>
                <th className="border p-2 text-left">#</th>
                <th className="border p-2 text-left">Client</th>
                <th className="border p-2 text-left">Reference</th>
                <th className="border p-2 text-left">Decision required</th>
                <th className="border p-2 text-left">Prepared by</th>
                <th className="border p-2 text-left">Recommendation</th>
                <th className="border p-2 text-left">Urgency</th>
                <th className="border p-2 text-left">Waiting</th>
              </tr>
            </thead>
            <tbody>
              {decisions.map((item, index) => (
                <tr key={item.intakeId}>
                  <td className="border p-2">{index + 1}</td>
                  <td className="border p-2">{item.clientName}</td>
                  <td className="border p-2">
                    {item.reference}
                    {item.inquiryReference ? ` / ${item.inquiryReference}` : ''}
                  </td>
                  <td className="border p-2">{item.decisionRequired}</td>
                  <td className="border p-2">{item.preparerName ?? 'Unassigned'}</td>
                  <td className="border p-2">
                    {item.recommendationStatus
                      ? RECOMMENDATION_STATUS_LABELS[item.recommendationStatus]
                      : 'None yet'}
                  </td>
                  <td className="border p-2">{URGENCY_LABEL[item.urgency]}</td>
                  <td className="border p-2">{formatWaited(item.waitedMs)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </PacketSection>

      <PacketSection index={2} heading="How to use this packet">
        <p>
          Each row is one intake that has completed conflict review and is waiting for your decision.
          A preparer&apos;s recommendation is advisory only; the final conflict decision is yours and is
          recorded separately in the system. For the full submission, parties, recommendation text and
          decision space for any item, print its individual Intake &amp; Conflict Packet.
        </p>
      </PacketSection>
    </PacketDocument>
  );
}
