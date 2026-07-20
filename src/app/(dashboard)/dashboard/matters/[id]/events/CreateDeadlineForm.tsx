'use client';

import { useState, useTransition } from 'react';
import { createDeadline } from '@/app/actions/deadline-actions';

type DeadlineSeverity = 'low' | 'medium' | 'high' | 'critical';

export function CreateDeadlineForm({ matterId }: { matterId: string }) {
  const [isPending, startTransition] = useTransition();
  const [title, setTitle] = useState('');
  const [dueDate, setDueDate] = useState('');
  const [severity, setSeverity] = useState<DeadlineSeverity>('high');

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    startTransition(async () => {
      const result = await createDeadline({
        matterId,
        title,
        dueDate: new Date(dueDate).toISOString(),
        severity,
      });
      if (result.ok) {
        setTitle('');
        setDueDate('');
        setSeverity('high');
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
          placeholder="e.g. File Answer to Complaint"
        />
      </div>
      <div>
        <label className="text-xs font-medium text-muted-foreground">Severity</label>
        <select
          value={severity}
          onChange={(event) => setSeverity(event.target.value as DeadlineSeverity)}
          className="mt-1 block w-full rounded-md border border-input bg-background px-3 py-1.5 text-sm"
        >
          <option value="low">Low</option>
          <option value="medium">Medium</option>
          <option value="high">High (Default)</option>
          <option value="critical">Critical</option>
        </select>
      </div>
      <div>
        <label className="text-xs font-medium text-muted-foreground">Due Date & Time</label>
        <input
          type="datetime-local"
          required
          value={dueDate}
          onChange={(event) => setDueDate(event.target.value)}
          className="mt-1 block w-full rounded-md border border-input bg-background px-3 py-1.5 text-sm"
        />
      </div>
      <button
        type="submit"
        disabled={isPending || !title || !dueDate}
        className="mt-2 rounded-md bg-destructive px-4 py-2 text-sm font-medium text-destructive-foreground hover:bg-destructive/90 disabled:opacity-50"
      >
        {isPending ? 'Saving...' : 'Record Deadline'}
      </button>
    </form>
  );
}
