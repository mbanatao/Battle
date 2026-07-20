import Link from 'next/link';
import { notFound } from 'next/navigation';
import { PageHeader } from '@/components/dashboard/PageHeader';
import { requireFirmContext } from '@/lib/auth/current-firm';
import { createClient } from '@/lib/supabase/server';
import { CreateFolderForm } from './CreateFolderForm';

type DocumentFolder = {
  id: string;
  name: string;
};

type VaultDocument = {
  id: string;
  title: string;
  document_status: string;
  privilege_state: string;
  current_version: number;
};

export default async function MatterVaultPage({ params }: { params: { id: string } }) {
  const context = await requireFirmContext();
  const supabase = await createClient();

  const { data: matter } = await supabase
    .from('matters')
    .select('id, matter_number, title')
    .eq('firm_id', context.firm.id)
    .eq('id', params.id)
    .single();

  if (!matter) notFound();

  const { data: foldersData } = await supabase
    .from('document_folders')
    .select('*')
    .eq('firm_id', context.firm.id)
    .eq('matter_id', matter.id)
    .order('name', { ascending: true });

  const { data: documentsData } = await supabase
    .from('documents')
    .select('*, versions:document_versions(*)')
    .eq('firm_id', context.firm.id)
    .eq('matter_id', matter.id)
    .order('created_at', { ascending: false });

  const folders = (foldersData ?? []) as DocumentFolder[];
  const documents = (documentsData ?? []) as VaultDocument[];

  return (
    <div className="space-y-8">
      <PageHeader
        eyebrow="Private Vault"
        title={`Documents for ${matter.matter_number}`}
        description="Securely store, version, and manage evidence and case files."
      />

      <div className="mb-4">
        <Link href={`/dashboard/matters/${matter.id}`} className="text-sm font-medium text-primary hover:underline">
          &larr; Back to Matter Workspace
        </Link>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-4">
        <div className="space-y-6 lg:col-span-1">
          <div className="rounded-lg border border-border bg-card p-6 shadow-sm">
            <h3 className="mb-4 text-lg font-semibold">Folders</h3>
            <CreateFolderForm matterId={matter.id} />

            <ul className="mt-4 space-y-2 text-sm">
              <li><span className="font-medium text-primary">All Documents</span></li>
              {folders.map((folder) => (
                <li key={folder.id} className="flex items-center border-l border-muted pl-2 text-muted-foreground">
                  <span className="mr-2">📁</span> {folder.name}
                </li>
              ))}
            </ul>
          </div>
        </div>

        <div className="space-y-4 lg:col-span-3">
          <div className="flex items-center justify-between border-b pb-2">
            <h3 className="text-lg font-semibold">Files</h3>
            <button className="rounded bg-primary px-3 py-1.5 text-xs text-primary-foreground hover:bg-primary/90">
              Upload File
            </button>
          </div>

          {documents.length === 0 ? (
            <p className="text-sm text-muted-foreground">No documents uploaded yet.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="bg-muted/50 text-muted-foreground">
                  <tr>
                    <th className="px-4 py-2 font-medium">Name</th>
                    <th className="px-4 py-2 font-medium">Status</th>
                    <th className="px-4 py-2 font-medium">Privilege</th>
                    <th className="px-4 py-2 font-medium">Version</th>
                    <th className="px-4 py-2 text-right font-medium">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y border-b">
                  {documents.map((document) => (
                    <tr key={document.id} className="hover:bg-muted/20">
                      <td className="px-4 py-3 font-medium">{document.title}</td>
                      <td className="px-4 py-3 capitalize">{document.document_status}</td>
                      <td className="px-4 py-3 capitalize">{document.privilege_state.replace('_', ' ')}</td>
                      <td className="px-4 py-3">v{document.current_version}</td>
                      <td className="px-4 py-3 text-right">
                        <button className="text-xs text-primary hover:underline">Preview</button>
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
