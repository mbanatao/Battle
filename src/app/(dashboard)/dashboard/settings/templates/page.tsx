import { requireFirmContext } from '@/lib/auth/current-firm';
import { createClient } from '@/lib/supabase/server';
import { PageHeader } from '@/components/dashboard/PageHeader';
import Link from 'next/link';

export default async function TemplatesSettingsPage() {
  const context = await requireFirmContext();
  const supabase = await createClient();

  const { data: templates } = await supabase
    .from('document_templates')
    .select('*, versions:document_template_versions(*)')
    .eq('firm_id', context.firm.id)
    .order('title', { ascending: true });

  return (
    <div className="space-y-8">
      <PageHeader
        eyebrow="Settings"
        title="Document Templates"
        description="Manage standard firm templates and automated generation rules."
      />

      <div className="flex justify-between items-center mb-6">
        <h3 className="text-lg font-semibold">Approved Templates</h3>
        <button className="bg-primary text-primary-foreground px-4 py-2 rounded-md text-sm font-medium hover:bg-primary/90">
          Upload New Template
        </button>
      </div>

      {templates?.length === 0 ? (
        <div className="rounded-lg border border-border bg-card p-8 text-center text-muted-foreground">
          No templates uploaded yet. Upload a DOCX file with variables to get started.
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {templates?.map((template: any) => (
            <div key={template.id} className="rounded-lg border border-border bg-card p-4 shadow-sm">
              <h4 className="font-semibold">{template.title}</h4>
              <p className="text-xs text-muted-foreground mt-1 mb-4">{template.description}</p>
              
              <div className="text-sm">
                <span className="font-medium text-muted-foreground">Active Version:</span>{' '}
                {template.versions?.find((v: any) => v.is_approved)?.version_number || 'None'}
              </div>
              <div className="text-sm mt-1">
                <span className="font-medium text-muted-foreground">Status:</span>{' '}
                <span className={template.is_active ? 'text-green-600' : 'text-red-600'}>
                  {template.is_active ? 'Active' : 'Inactive'}
                </span>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
