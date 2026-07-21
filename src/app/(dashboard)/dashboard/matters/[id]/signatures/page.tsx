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
  provider_envelope_id: string | null;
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

function isDemoEnvelope(providerEnvelopeId: string | null): boolean {
  return Boolean(
    providerEnvelopeId
      && (providerEnvelopeId.startsWith('env_') || providerEnvelopeId.startsWith('MOCK-')),
  );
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
      provider_envelope_id: request.provider_envelope_id,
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
        description="DocuSign is not live. No new envelope can be sent, and historical demo records are identified below."
      />

      <div className="mb-4">
        <Link href={`/dashboard/matters/${matter.id}`} className="text-sm font-medium text-primary hover:underline">
          &larr; Back to Matter Workspace
        </Link>
      </div>

      <div className="rounded-md border border-amber-300 bg-amber-50 p-4 text-sm text-amber-950">
        <p className="font-semibold">Demo / non-live integration</p>
        <p className="mt-1 text-xs">
          A status shown here is a database record only. It is not proof that DocuSign received an envelope or that a signer completed a legal signature.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div className="space-y-4 lg:col-span-2">
          <h3 className="border-b pb-2 text-lg font-semibold">Recorded Requests</h3>
          {requests.length === 0 ? (
            <p className="text-sm text-muted-foreground">No signature request records.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="bg-muted/50 text-muted-foreground">
                  <tr>
                    <th className="px-4 py-2 font-medium">Document</th>
                    <th className="px-4 py-2 font-medium">Signers</th>
                    <th className="px-4 py-2 font-medium">Record status</th>
                    <th className="px-4 py-2 font-medium">Recorded</th>
                  </tr>
                </thead>
                <tbody className="divide-y border-b">
                  {requests.map((request) => {
                    const demo = isDemoEnvelope(request.provider_envelope_id);
                    return (
                      <tr key={request.id} className="hover:bg-muted/20">
                        <td className="px-4 py-3 font-medium">
                          {request.document_versions?.documents?.title || 'Unknown document'}
                        </td>
                        <td className="px-4 py-3">
                          {request.signers?.map((signer) => signer.name).join(', ') || 'No signer details'}
                        </td>
                        <td className="px-4 py-3">
                          <span className={`rounded px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider ${
                            demo ? 'bg-amber-100 text-amber-900' : 'bg-gray-100 text-gray-800'
                          }`}>
                            {demo ? `Demo — ${request.status}` : `Unverified — ${request.status}`}
                          </span>
                        </td>
                        <td className="whitespace-nowrap px-4 py-3 text-muted-foreground">
                          {new Date(request.created_at).toLocaleDateString()}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>

        <div className="space-y-6">
          <div className="rounded-lg border border-border bg-card p-6 shadow-sm">
            <h3 className="mb-4 text-lg font-semibold">New Request</h3>
            <RequestSignatureForm availableDocs={documents} />
          </div>
        </div>
      </div>
    </div>
  );
}
