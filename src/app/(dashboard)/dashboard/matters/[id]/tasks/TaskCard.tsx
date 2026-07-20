'use client';

import { useState, useTransition } from 'react';
import { updateTaskWithConcurrency } from '@/app/actions/task-actions';

export function TaskCard({ task, staffList, matterId }: { task: any, staffList: any[], matterId: string }) {
  const [isPending, startTransition] = useTransition();
  const [status, setStatus] = useState(task.status);

  const handleStatusChange = (newStatus: string) => {
    setStatus(newStatus);
    startTransition(async () => {
      const res = await updateTaskWithConcurrency({
        taskId: task.id,
        matterId,
        expectedVersion: task.row_version,
        title: task.title,
        description: task.description,
        status: newStatus as any,
        priority: task.priority,
        assignedTo: task.assigned_to,
        dueAt: task.due_at
      });
      if (!res.ok) {
        alert(res.message);
        setStatus(task.status); // revert on UI
      }
    });
  };

  return (
    <article className={`rounded-lg border bg-card p-4 shadow-sm ${status === 'completed' ? 'opacity-60 grayscale bg-muted/50' : 'border-border'}`}>
      <div className="flex justify-between items-start mb-2">
        <div>
          <span className={`text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded ${
            task.priority === 'urgent' ? 'bg-red-100 text-red-800' :
            task.priority === 'high' ? 'bg-orange-100 text-orange-800' :
            'bg-gray-100 text-gray-800'
          }`}>
            {task.priority}
          </span>
          <h4 className="font-semibold text-base mt-1">{task.title}</h4>
        </div>
        <select
          value={status}
          onChange={(e) => handleStatusChange(e.target.value)}
          disabled={isPending}
          className="text-xs border rounded p-1"
        >
          <option value="open">Open</option>
          <option value="in_progress">In Progress</option>
          <option value="in_review">In Review</option>
          <option value="completed">Completed</option>
          <option value="cancelled">Cancelled</option>
        </select>
      </div>
      
      {task.description && (
        <p className="text-sm text-muted-foreground mb-3">{task.description}</p>
      )}

      <div className="flex justify-between items-center text-xs text-muted-foreground mt-4 pt-3 border-t">
        <div>
          <span className="font-semibold text-foreground">Assignee:</span> {task.assignee?.display_name || 'Unassigned'}
        </div>
        <div>
          {task.due_at ? (
            <span className={new Date(task.due_at) < new Date() && status !== 'completed' ? 'text-destructive font-semibold' : ''}>
              Due: {new Date(task.due_at).toLocaleDateString()}
            </span>
          ) : 'No due date'}
        </div>
      </div>
    </article>
  );
}
