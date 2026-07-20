import { notFound } from 'next/navigation';
import { requireFirmContext } from '@/lib/auth/current-firm';
import { createClient } from '@/lib/supabase/server';
import { PageHeader } from '@/components/dashboard/PageHeader';
import { CreateTaskForm } from './CreateTaskForm';
import { TaskCard } from './TaskCard';
import Link from 'next/link';

export default async function MatterTasksPage({ params }: { params: { id: string } }) {
  const context = await requireFirmContext();
  const supabase = await createClient();

  const { data: matter } = await supabase
    .from('matters')
    .select('id, matter_number, title')
    .eq('firm_id', context.firm.id)
    .eq('id', params.id)
    .single();

  if (!matter) notFound();

  const { data: tasks } = await supabase
    .from('tasks')
    .select('*, assignee:profiles!tasks_assigned_to_fkey(display_name)')
    .eq('firm_id', context.firm.id)
    .eq('matter_id', matter.id)
    .order('created_at', { ascending: false });

  const { data: team } = await supabase
    .from('matter_memberships')
    .select('user_id, profiles!matter_memberships_user_id_fkey(display_name)')
    .eq('firm_id', context.firm.id)
    .eq('matter_id', matter.id);

  const staffList = team?.map((t: any) => ({
    id: t.user_id,
    name: t.profiles?.display_name || 'Unknown'
  })) || [];

  return (
    <div className="space-y-8">
      <PageHeader
        eyebrow="Tasks"
        title={`Tasks for ${matter.matter_number}`}
        description="Manage assignments, deadlines, and execution for this matter."
      />

      <div className="mb-4">
        <Link href={`/dashboard/matters/${matter.id}`} className="text-sm font-medium text-primary hover:underline">
          &larr; Back to Matter Workspace
        </Link>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div className="lg:col-span-2 space-y-4">
          <h3 className="text-lg font-semibold border-b pb-2">Active Tasks</h3>
          {tasks?.length === 0 ? (
            <p className="text-sm text-muted-foreground">No tasks created yet.</p>
          ) : (
            <div className="grid gap-4">
              {tasks?.map((task: any) => (
                <TaskCard key={task.id} task={task} staffList={staffList} matterId={matter.id} />
              ))}
            </div>
          )}
        </div>
        
        <div className="space-y-6">
          <div className="rounded-lg border border-border bg-card p-6 shadow-sm">
            <h3 className="mb-4 text-lg font-semibold">Create Task</h3>
            <CreateTaskForm matterId={matter.id} staffList={staffList} />
          </div>
        </div>
      </div>
    </div>
  );
}
