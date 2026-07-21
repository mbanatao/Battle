import { PageHeader } from '@/components/dashboard/PageHeader';
import { requireFirmContext } from '@/lib/auth/current-firm';
import { createClient } from '@/lib/supabase/server';

type TemplateVersion = {
  id: string;
  version_number: number;
  is_approved: boolean;
};

type DocumentTemplate = {
  id: string;
  title: string;
  description: string | null;
  is_active: boolean;
  versions: TemplateVersion[] | null;
};

export default async function TemplatesSettingsPage() {
  const context = await requireFirmContext();
  const supabase = await createClient();

  const { data: templatesData } = await supabase
    .from('document_templates')
    .select('*, versions:document_template_versions(*)')
    .eq('firm_id', context.firm.id)
    .order('title', { ascending: true });

  const templates = (templatesData ?? []) as DocumentTemplate[];

  return (
    <div className="space-y-8">
      <PageHeader
        eyebrow="Settings"
        title="Document Templates"
        description="Manage standard firm templates and automated generation rules."
      />

      <div className="mb-6 flex items-center justify-between">
        <h3 className="text-lg font-semibold">Approved Templates</h3>
        <button className="rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:bg-primary/90">
          Upload New Template
        </button>
      </div>

      {templates.length === 0 ? (
        <div className="rounded-lg border border-border bg-card p-8 text-center text-muted-foreground">
          No templates uploaded yet. Upload a DOCX file with variables to get started.
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
          {templates.map((template) => {
            const activeVersion = template.versions?.find((version) => version.is_approved);
            return (
              <div key={template.id} className="rounded-lg border border-border bg-card p-4 shadow-sm">
                <h4 className="font-semibold">{template.title}</h4>
                <p className="mb-4 mt-1 text-xs text-muted-foreground">{template.description}</p>

                <div className="text-sm">
                  <span className="font-medium text-muted-foreground">Active Version:</span>{' '}
                  {activeVersion?.version_number || 'None'}
                </div>
                <div className="mt-1 text-sm">
                  <span className="font-medium text-muted-foreground">Status:</span>{' '}
                  <span className={template.is_active ? 'text-green-600' : 'text-red-600'}>
                    {template.is_active ? 'Active' : 'Inactive'}
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
