import Link from 'next/link';
import { notFound } from 'next/navigation';
import { PageHeader } from '@/components/dashboard/PageHeader';
import { requireFirmContext } from '@/lib/auth/current-firm';
import { createClient } from '@/lib/supabase/server';
import { RequestSignatureForm } from './RequestSignatureForm';

type SignatureSigner = {
  name: string;
  email?: string;
  role?: string;
};

type DocumentSummary = { title: string | null };

type SignatureDocumentVersion = {
  file_name: string;
  documents: DocumentSummary | null;
};

type SignatureRequest = {
  id: string;
  status: string;
  created_at: string;
  signers: SignatureSigner[] | null;
  document_versions: SignatureDocumentVersion | null;
};

type RawSignatureDocumentVersion = Omit<SignatureDocumentVersion, 'documents'> & {
  documents: DocumentSummary | DocumentSummary[] | null;
};

type RawSignatureRequest = Omit<SignatureRequest, 'document_versions'> & {
  document_versions: RawSignatureDocumentVersion | RawSignatureDocumentVersion[] | null;
};

type AvailableDocument = {
  id: string;
  file_name: string;
  documents: DocumentSummary | null;
};

type RawAvailableDocument = Omit<AvailableDocument, 'documents'> & {
  documents: DocumentSummary | DocumentSummary[] | null;
};

function firstRelated<T>(value: T | T[] | null | undefined): T | null {
  if (Array.isArray(value)) return value[0] ?? null;
  return value ?? null;
}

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

  const { data: requestsData } = await supabase
    .from('signature_requests')
    .select('*, document_versions(file_name, documents(title))')
    .eq('firm_id', context.firm.id)
    .eq('matter_id', matter.id)
    .order('created_at', { ascending: false });

  const { data: documentsData } = await supabase
    .from('document_versions')
    .select('id, file_name, documents!inner(title, matter_id)')
    .eq('firm_id', context.firm.id)
    .eq('documents.matter_id', matter.id);

  const requests: SignatureRequest[] = ((requestsData ?? []) as unknown as RawSignatureRequest[]).map((request) => {
    const documentVersion = firstRelated(request.document_versions);
    return {
      id: request.id,
      status: request.status,
      created_at: request.created_at,
      signers: request.signers,
      document_versions: documentVersion
        ? {
            file_name: documentVersion.file_name,
            documents: firstRelated(documentVersion.documents),
          }
        : null,
    };
  });
  const documents: AvailableDocument[] = ((documentsData ?? []) as unknown as RawAvailableDocument[]).map((document) => ({
    id: document.id,
    file_name: document.file_name,
    documents: firstRelated(document.documents),
  }));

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
        <div className="space-y-4 lg:col-span-2">
          <h3 className="border-b pb-2 text-lg font-semibold">Active Requests</h3>
          {requests.length === 0 ? (
            <p className="text-sm text-muted-foreground">No signature requests sent.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="bg-muted/50 text-muted-foreground">
                  <tr>
                    <th className="px-4 py-2 font-medium">Document</th>
                    <th className="px-4 py-2 font-medium">Signers</th>
                    <th className="px-4 py-2 font-medium">Status</th>
                    <th className="px-4 py-2 font-medium">Sent</th>
                  </tr>
                </thead>
                <tbody className="divide-y border-b">
                  {requests.map((request) => (
                    <tr key={request.id} className="hover:bg-muted/20">
                      <td className="px-4 py-3 font-medium">
                        {request.document_versions?.documents?.title || 'Unknown document'}
                      </td>
                      <td className="px-4 py-3">
                        {request.signers?.map((signer) => signer.name).join(', ') || 'No signer details'}
                      </td>
                      <td className="px-4 py-3 capitalize">
                        <span className={`rounded px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider ${
                          request.status === 'completed' ? 'bg-green-100 text-green-800' :
                          request.status === 'sent' ? 'bg-blue-100 text-blue-800' :
                          'bg-gray-100 text-gray-800'
                        }`}>
                          {request.status}
                        </span>
                      </td>
                      <td className="whitespace-nowrap px-4 py-3 text-muted-foreground">
                        {new Date(request.created_at).toLocaleDateString()}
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
            <RequestSignatureForm matterId={matter.id} availableDocs={documents} />
          </div>
        </div>
      </div>
    </div>
  );
}
