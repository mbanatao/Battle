import { notFound } from 'next/navigation';
import { requireFirmContext } from '@/lib/auth/current-firm';
import { createClient } from '@/lib/supabase/server';
import { PageHeader } from '@/components/dashboard/PageHeader';
import { RequestSignatureForm } from './RequestSignatureForm';
import Link from 'next/link';

export default async function MatterSignaturesPage({ params }: { params: { id: string } }) {
  const context = await requireFirmContext();
  const supabase = await createClient();

  const { data: matter } = await supabase
    .from('matters')
    .select('id, matter_number, title')
    .eq('firm_id', context.firm.id)
    .eq('id', params.id)
    .single();

  if (!matter) notFound();

  const { data: requests } = await supabase
    .from('signature_requests')
    .select('*, document_versions(file_name, documents(title))')
    .eq('firm_id', context.firm.id)
    .eq('matter_id', matter.id)
    .order('created_at', { ascending: false });

  // Get available docs for dropdown
  const { data: documents } = await supabase
    .from('document_versions')
    .select('id, file_name, documents(title)')
    .eq('firm_id', context.firm.id)
    .eq('documents.matter_id', matter.id);

  return (
    <div className="space-y-8">
      <PageHeader
        eyebrow="Signatures"
        title={`E-Signatures for ${matter.matter_number}`}
        description="Track and manage DocuSign envelopes for this matter."
      />

      <div className="mb-4">
        <Link href={`/dashboard/matters/${matter.id}`} className="text-sm font-medium text-primary hover:underline">
          &larr; Back to Matter Workspace
        </Link>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div className="lg:col-span-2 space-y-4">
          <h3 className="text-lg font-semibold border-b pb-2">Active Requests</h3>
          {requests?.length === 0 ? (
            <p className="text-sm text-muted-foreground">No signature requests sent.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm text-left">
                <thead className="bg-muted/50 text-muted-foreground">
                  <tr>
                    <th className="px-4 py-2 font-medium">Document</th>
                    <th className="px-4 py-2 font-medium">Signers</th>
                    <th className="px-4 py-2 font-medium">Status</th>
                    <th className="px-4 py-2 font-medium">Sent</th>
                  </tr>
                </thead>
                <tbody className="divide-y border-b">
                  {requests?.map((req: any) => (
                    <tr key={req.id} className="hover:bg-muted/20">
                      <td className="px-4 py-3 font-medium">
                        {req.document_versions?.documents?.title || 'Unknown Doc'}
                      </td>
                      <td className="px-4 py-3">
                        {req.signers?.map((s: any) => s.name).join(', ')}
                      </td>
                      <td className="px-4 py-3 capitalize">
                        <span className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider ${
                          req.status === 'completed' ? 'bg-green-100 text-green-800' :
                          req.status === 'sent' ? 'bg-blue-100 text-blue-800' :
                          'bg-gray-100 text-gray-800'
                        }`}>
                          {req.status}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-muted-foreground whitespace-nowrap">
                        {new Date(req.created_at).toLocaleDateString()}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
        
        <div className="space-y-6">
          <div className="rounded-lg border border-border bg-card p-6 shadow-sm">
            <h3 className="mb-4 text-lg font-semibold">New Request</h3>
            <RequestSignatureForm matterId={matter.id} availableDocs={documents || []} />
          </div>
        </div>
      </div>
    </div>
  );
}
