'use client';

import { useState, useTransition } from 'react';
import { updateDeadlineConcurrently } from '@/app/actions/deadline-actions';

type Deadline = {
  id: string;
  title: string;
  due_date: string;
  row_version: number;
  severity: 'low' | 'medium' | 'high' | 'critical';
  confirmation_state: string | null;
};

export function DeadlineCard({ deadline, matterId }: { deadline: Deadline; matterId: string }) {
  const [isPending, startTransition] = useTransition();
  const [isEditing, setIsEditing] = useState(false);
  const [newDueDate, setNewDueDate] = useState('');
  const [reason, setReason] = useState('');

  const handleUpdate = (event: React.FormEvent) => {
    event.preventDefault();
    startTransition(async () => {
      const result = await updateDeadlineConcurrently({
        deadlineId: deadline.id,
        matterId,
        expectedVersion: deadline.row_version,
        title: deadline.title,
        dueDate: new Date(newDueDate).toISOString(),
        reason,
      });
      if (result.ok) {
        setIsEditing(false);
        setReason('');
      } else {
        alert(result.message);
      }
    });
  };

  return (
    <article className="rounded-lg border border-border bg-card p-4 shadow-sm">
      <div className="mb-2 flex items-start justify-between">
        <div>
          <span className={`rounded px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider ${
            deadline.severity === 'critical' ? 'bg-red-100 text-red-800' :
            deadline.severity === 'high' ? 'bg-orange-100 text-orange-800' :
            'bg-gray-100 text-gray-800'
          }`}>
            {deadline.severity}
          </span>
          <h4 className="mt-1 text-base font-semibold">{deadline.title}</h4>
        </div>
        {!isEditing && (
          <button
            onClick={() => {
              setIsEditing(true);
              setNewDueDate(deadline.due_date.slice(0, 16));
            }}
            className="text-xs text-primary underline"
          >
            Edit Date
          </button>
        )}
      </div>

      {!isEditing ? (
        <div className="mt-3">
          <p className="text-sm font-medium">Due: {new Date(deadline.due_date).toLocaleString()}</p>
          <p className="mt-1 text-xs text-muted-foreground">Status: {deadline.confirmation_state || 'unconfirmed'}</p>
        </div>
      ) : (
        <form onSubmit={handleUpdate} className="mt-3 space-y-3 rounded border bg-muted/20 p-3">
          <div>
            <label className="text-xs font-medium text-muted-foreground">New Due Date</label>
            <input
              type="datetime-local"
              required
              value={newDueDate}
              onChange={(event) => setNewDueDate(event.target.value)}
              className="mt-1 block w-full rounded-md border border-input bg-background px-2 py-1 text-sm"
            />
          </div>
          <div>
            <label className="text-xs font-medium text-muted-foreground">Reason for Change (Required)</label>
            <input
              type="text"
              required
              value={reason}
              onChange={(event) => setReason(event.target.value)}
              className="mt-1 block w-full rounded-md border border-input bg-background px-2 py-1 text-sm"
              placeholder="e.g. Judge granted extension"
            />
          </div>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setIsEditing(false)} className="rounded border px-3 py-1 text-xs hover:bg-muted">Cancel</button>
            <button type="submit" disabled={isPending || !reason} className="rounded bg-primary px-3 py-1 text-xs text-primary-foreground hover:bg-primary/90">
              {isPending ? 'Saving...' : 'Confirm Change'}
            </button>
          </div>
        </form>
      )}
    </article>
  );
}
