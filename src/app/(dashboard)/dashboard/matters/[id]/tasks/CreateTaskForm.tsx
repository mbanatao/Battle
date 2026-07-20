'use client';

import { useState, useTransition } from 'react';
import { createTask } from '@/app/actions/task-actions';

type TaskPriority = 'low' | 'normal' | 'high' | 'urgent';
type StaffOption = { id: string; name: string };

export function CreateTaskForm({ matterId, staffList }: { matterId: string; staffList: StaffOption[] }) {
  const [isPending, startTransition] = useTransition();
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [priority, setPriority] = useState<TaskPriority>('normal');
  const [assignedTo, setAssignedTo] = useState('');
  const [dueAt, setDueAt] = useState('');

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    startTransition(async () => {
      const result = await createTask({
        matterId,
        title,
        description: description || undefined,
        priority,
        assignedTo: assignedTo || undefined,
        dueAt: dueAt ? new Date(dueAt).toISOString() : undefined,
      });
      if (result.ok) {
        setTitle('');
        setDescription('');
        setAssignedTo('');
        setDueAt('');
        setPriority('normal');
      } else {
        alert(result.message);
      }
    });
  };

  return (
    <form onSubmit={handleSubmit} className="grid gap-3">
      <div>
        <label className="text-xs font-medium text-muted-foreground">Title</label>
        <input
          type="text"
          required
          value={title}
          onChange={(event) => setTitle(event.target.value)}
          className="mt-1 block w-full rounded-md border border-input bg-background px-3 py-1.5 text-sm"
          placeholder="e.g. Draft pleading"
        />
      </div>
      <div>
        <label className="text-xs font-medium text-muted-foreground">Description</label>
        <textarea
          value={description}
          onChange={(event) => setDescription(event.target.value)}
          className="mt-1 h-20 block w-full rounded-md border border-input bg-background px-3 py-1.5 text-sm"
        />
      </div>
      <div className="grid grid-cols-2 gap-2">
        <div>
          <label className="text-xs font-medium text-muted-foreground">Priority</label>
          <select
            value={priority}
            onChange={(event) => setPriority(event.target.value as TaskPriority)}
            className="mt-1 block w-full rounded-md border border-input bg-background px-3 py-1.5 text-sm"
          >
            <option value="low">Low</option>
            <option value="normal">Normal</option>
            <option value="high">High</option>
            <option value="urgent">Urgent</option>
          </select>
        </div>
        <div>
          <label className="text-xs font-medium text-muted-foreground">Assignee</label>
          <select
            value={assignedTo}
            onChange={(event) => setAssignedTo(event.target.value)}
            className="mt-1 block w-full rounded-md border border-input bg-background px-3 py-1.5 text-sm"
          >
            <option value="">Unassigned</option>
            {staffList.map((staff) => (
              <option key={staff.id} value={staff.id}>{staff.name}</option>
            ))}
          </select>
        </div>
      </div>
      <div>
        <label className="text-xs font-medium text-muted-foreground">Due Date & Time</label>
        <input
          type="datetime-local"
          value={dueAt}
          onChange={(event) => setDueAt(event.target.value)}
          className="mt-1 block w-full rounded-md border border-input bg-background px-3 py-1.5 text-sm"
        />
      </div>
      <button
        type="submit"
        disabled={isPending || !title}
        className="mt-2 rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:bg-primary/90 disabled:opacity-50"
      >
        {isPending ? 'Creating...' : 'Create Task'}
      </button>
    </form>
  );
}
