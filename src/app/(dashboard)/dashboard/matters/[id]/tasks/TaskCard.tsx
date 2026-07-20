'use client';

import { useState, useTransition } from 'react';
import { updateTaskWithConcurrency } from '@/app/actions/task-actions';

type TaskStatus = 'open' | 'in_progress' | 'in_review' | 'completed' | 'cancelled';
type TaskPriority = 'low' | 'normal' | 'high' | 'urgent';
type StaffOption = { id: string; name: string };

type Task = {
  id: string;
  title: string;
  description: string | null;
  status: TaskStatus;
  priority: TaskPriority;
  assigned_to: string | null;
  due_at: string | null;
  row_version: number;
  assignee: { display_name: string | null } | null;
};

export function TaskCard({ task, staffList, matterId }: { task: Task; staffList: StaffOption[]; matterId: string }) {
  const [isPending, startTransition] = useTransition();
  const [status, setStatus] = useState<TaskStatus>(task.status);

  const handleStatusChange = (newStatus: TaskStatus) => {
    setStatus(newStatus);
    startTransition(async () => {
      const result = await updateTaskWithConcurrency({
        taskId: task.id,
        matterId,
        expectedVersion: task.row_version,
        title: task.title,
        description: task.description || undefined,
        status: newStatus,
        priority: task.priority,
        assignedTo: task.assigned_to,
        dueAt: task.due_at,
      });
      if (!result.ok) {
        alert(result.message);
        setStatus(task.status);
      }
    });
  };

  const assigneeName = task.assignee?.display_name
    || staffList.find((staff) => staff.id === task.assigned_to)?.name
    || 'Unassigned';

  return (
    <article className={`rounded-lg border bg-card p-4 shadow-sm ${status === 'completed' ? 'bg-muted/50 opacity-60 grayscale' : 'border-border'}`}>
      <div className="mb-2 flex items-start justify-between">
        <div>
          <span className={`rounded px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider ${
            task.priority === 'urgent' ? 'bg-red-100 text-red-800' :
            task.priority === 'high' ? 'bg-orange-100 text-orange-800' :
            'bg-gray-100 text-gray-800'
          }`}>
            {task.priority}
          </span>
          <h4 className="mt-1 text-base font-semibold">{task.title}</h4>
        </div>
        <select
          value={status}
          onChange={(event) => handleStatusChange(event.target.value as TaskStatus)}
          disabled={isPending}
          className="rounded border p-1 text-xs"
        >
          <option value="open">Open</option>
          <option value="in_progress">In Progress</option>
          <option value="in_review">In Review</option>
          <option value="completed">Completed</option>
          <option value="cancelled">Cancelled</option>
        </select>
      </div>

      {task.description && (
        <p className="mb-3 text-sm text-muted-foreground">{task.description}</p>
      )}

      <div className="mt-4 flex items-center justify-between border-t pt-3 text-xs text-muted-foreground">
        <div>
          <span className="font-semibold text-foreground">Assignee:</span> {assigneeName}
        </div>
        <div>
          {task.due_at ? (
            <span className={new Date(task.due_at) < new Date() && status !== 'completed' ? 'font-semibold text-destructive' : ''}>
              Due: {new Date(task.due_at).toLocaleDateString()}
            </span>
          ) : 'No due date'}
        </div>
      </div>
    </article>
  );
}
