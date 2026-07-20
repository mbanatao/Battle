import Link from 'next/link';
import { notFound } from 'next/navigation';
import { PageHeader } from '@/components/dashboard/PageHeader';
import { requireFirmContext } from '@/lib/auth/current-firm';
import { createClient } from '@/lib/supabase/server';
import { CreateDeadlineForm } from './CreateDeadlineForm';
import { DeadlineCard } from './DeadlineCard';

type DeadlineRow = {
  id: string;
  title: string;
  due_date: string;
  row_version: number;
  severity: 'low' | 'medium' | 'high' | 'critical';
  confirmation_state: string | null;
};

export default async function MatterEventsPage({ params }: { params: { id: string } }) {
  const context = await requireFirmContext();
  const supabase = await createClient();

  const { data: matter } = await supabase
    .from('matters')
    .select('id, matter_number, title')
    .eq('firm_id', context.firm.id)
    .eq('id', params.id)
    .single();

  if (!matter) notFound();

  const { data: deadlinesData } = await supabase
    .from('deadlines')
    .select('*')
    .eq('firm_id', context.firm.id)
    .eq('matter_id', matter.id)
    .order('due_date', { ascending: true });

  const deadlines = (deadlinesData ?? []) as DeadlineRow[];

  return (
    <div className="space-y-8">
      <PageHeader
        eyebrow="Events & Deadlines"
        title={`Calendar for ${matter.matter_number}`}
        description="Track critical case deadlines and hearings."
      />

      <div className="mb-4">
        <Link href={`/dashboard/matters/${matter.id}`} className="text-sm font-medium text-primary hover:underline">
          &larr; Back to Matter Workspace
        </Link>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div className="space-y-4 lg:col-span-2">
          <h3 className="border-b pb-2 text-lg font-semibold">Upcoming Deadlines</h3>
          {deadlines.length === 0 ? (
            <p className="text-sm text-muted-foreground">No deadlines recorded yet.</p>
          ) : (
            <div className="grid gap-4">
              {deadlines.map((deadline) => (
                <DeadlineCard key={deadline.id} deadline={deadline} matterId={matter.id} />
              ))}
            </div>
          )}
        </div>

        <div className="space-y-6">
          <div className="rounded-lg border border-border bg-card p-6 shadow-sm">
            <h3 className="mb-4 text-lg font-semibold">Record Deadline</h3>
            <CreateDeadlineForm matterId={matter.id} />
          </div>
        </div>
      </div>
    </div>
  );
}
