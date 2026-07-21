import Link from 'next/link';
import { notFound } from 'next/navigation';
import { PageHeader } from '@/components/dashboard/PageHeader';
import { requireFirmContext } from '@/lib/auth/current-firm';
import { createClient } from '@/lib/supabase/server';
import { CreateTaskForm } from './CreateTaskForm';
import { TaskCard } from './TaskCard';

type Profile = { display_name: string | null };

type TeamMember = {
  user_id: string;
  profiles: Profile | null;
};

type RawTeamMember = Omit<TeamMember, 'profiles'> & {
  profiles: Profile | Profile[] | null;
};

type TaskRow = {
  id: string;
  title: string;
  description: string | null;
  status: 'open' | 'in_progress' | 'in_review' | 'completed' | 'cancelled';
  priority: 'low' | 'normal' | 'high' | 'urgent';
  assigned_to: string | null;
  due_at: string | null;
  row_version: number;
  assignee: Profile | null;
};

type RawTaskRow = Omit<TaskRow, 'assignee'> & {
  assignee: Profile | Profile[] | null;
};

function firstRelated<T>(value: T | T[] | null | undefined): T | null {
  if (Array.isArray(value)) return value[0] ?? null;
  return value ?? null;
}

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

  const { data: tasksData } = await supabase
    .from('tasks')
    .select('*, assignee:profiles!tasks_assigned_to_fkey(display_name)')
    .eq('firm_id', context.firm.id)
    .eq('matter_id', matter.id)
    .order('created_at', { ascending: false });

  const { data: teamData } = await supabase
    .from('matter_memberships')
    .select('user_id, profiles!matter_memberships_user_id_fkey(display_name)')
    .eq('firm_id', context.firm.id)
    .eq('matter_id', matter.id);

  const team: TeamMember[] = ((teamData ?? []) as unknown as RawTeamMember[]).map((member) => ({
    user_id: member.user_id,
    profiles: firstRelated(member.profiles),
  }));
  const staffList = team.map((member) => ({
    id: member.user_id,
    name: member.profiles?.display_name || 'Unknown',
  }));
  const tasks: TaskRow[] = ((tasksData ?? []) as unknown as RawTaskRow[]).map((task) => ({
    ...task,
    assignee: firstRelated(task.assignee),
  }));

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
        <div className="space-y-4 lg:col-span-2">
          <h3 className="border-b pb-2 text-lg font-semibold">Active Tasks</h3>
          {tasks.length === 0 ? (
            <p className="text-sm text-muted-foreground">No tasks created yet.</p>
          ) : (
            <div className="grid gap-4">
              {tasks.map((task) => (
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
