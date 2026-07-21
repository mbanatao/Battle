import Link from 'next/link';
import { notFound } from 'next/navigation';
import { PageHeader } from '@/components/dashboard/PageHeader';
import { requireFirmContext } from '@/lib/auth/current-firm';
import { createClient } from '@/lib/supabase/server';
import { RecordEvidenceForm } from './RecordEvidenceForm';

type EvidenceItem = {
  id: string;
  identifier: string;
  description: string;
  acquired_at: string;
  integrity_state: string;
};

export default async function MatterEvidencePage({ params }: { params: { id: string } }) {
  const context = await requireFirmContext();
  const supabase = await createClient();

  const { data: matter } = await supabase
    .from('matters')
    .select('id, matter_number, title')
    .eq('firm_id', context.firm.id)
    .eq('id', params.id)
    .single();

  if (!matter) notFound();

  const { data: evidenceData } = await supabase
    .from('evidence_items')
    .select('*, collector:profiles!evidence_items_collector_id_fkey(display_name)')
    .eq('firm_id', context.firm.id)
    .eq('matter_id', matter.id)
    .order('acquired_at', { ascending: false });

  const evidence = (evidenceData ?? []) as EvidenceItem[];

  return (
    <div className="space-y-8">
      <PageHeader
        eyebrow="Evidence"
        title={`Chain of Custody for ${matter.matter_number}`}
        description="Strict, immutable logging of physical and digital evidence items."
      />

      <div className="mb-4">
        <Link href={`/dashboard/matters/${matter.id}`} className="text-sm font-medium text-primary hover:underline">
          &larr; Back to Matter Workspace
        </Link>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-4">
        <div className="space-y-6 lg:col-span-1">
          <div className="rounded-lg border border-border bg-card p-6 shadow-sm">
            <h3 className="mb-4 text-lg font-semibold">Record Item</h3>
            <RecordEvidenceForm matterId={matter.id} />
          </div>
        </div>

        <div className="space-y-4 lg:col-span-3">
          <div className="flex items-center justify-between border-b pb-2">
            <h3 className="text-lg font-semibold">Evidence Registry</h3>
          </div>

          {evidence.length === 0 ? (
            <p className="text-sm text-muted-foreground">No evidence items recorded yet.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="bg-muted/50 text-muted-foreground">
                  <tr>
                    <th className="px-4 py-2 font-medium">Identifier</th>
                    <th className="px-4 py-2 font-medium">Description</th>
                    <th className="px-4 py-2 font-medium">Acquired</th>
                    <th className="px-4 py-2 font-medium">Integrity</th>
                    <th className="px-4 py-2 text-right font-medium">Chain of Custody</th>
                  </tr>
                </thead>
                <tbody className="divide-y border-b">
                  {evidence.map((item) => (
                    <tr key={item.id} className="hover:bg-muted/20">
                      <td className="px-4 py-3 font-medium whitespace-nowrap">{item.identifier}</td>
                      <td className="px-4 py-3">{item.description}</td>
                      <td className="px-4 py-3 whitespace-nowrap">{new Date(item.acquired_at).toLocaleDateString()}</td>
                      <td className="px-4 py-3 capitalize">
                        <span className={`rounded px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider ${
                          item.integrity_state === 'verified' ? 'bg-green-100 text-green-800' :
                          item.integrity_state === 'compromised' ? 'bg-red-100 text-red-800' :
                          'bg-yellow-100 text-yellow-800'
                        }`}>
                          {item.integrity_state}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-right">
                        <button className="text-xs text-primary hover:underline">View Log</button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
