'use client';

import { useState, useTransition } from 'react';
import { updateDeadlineConcurrently } from '@/app/actions/deadline-actions';

export function DeadlineCard({ deadline, matterId }: { deadline: any, matterId: string }) {
  const [isPending, startTransition] = useTransition();
  const [isEditing, setIsEditing] = useState(false);
  const [newDueDate, setNewDueDate] = useState('');
  const [reason, setReason] = useState('');

  const handleUpdate = (e: React.FormEvent) => {
    e.preventDefault();
    startTransition(async () => {
      const res = await updateDeadlineConcurrently({
        deadlineId: deadline.id,
        matterId,
        expectedVersion: deadline.row_version,
        title: deadline.title,
        dueDate: new Date(newDueDate).toISOString(),
        reason
      });
      if (res.ok) {
        setIsEditing(false);
        setReason('');
      } else {
        alert(res.message);
      }
    });
  };

  return (
    <article className="rounded-lg border border-border bg-card p-4 shadow-sm">
      <div className="flex justify-between items-start mb-2">
        <div>
          <span className={`text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded ${
            deadline.severity === 'critical' ? 'bg-red-100 text-red-800' :
            deadline.severity === 'high' ? 'bg-orange-100 text-orange-800' :
            'bg-gray-100 text-gray-800'
          }`}>
            {deadline.severity}
          </span>
          <h4 className="font-semibold text-base mt-1">{deadline.title}</h4>
        </div>
        {!isEditing && (
          <button 
            onClick={() => { setIsEditing(true); setNewDueDate(deadline.due_date.slice(0, 16)); }} 
            className="text-xs text-primary underline"
          >
            Edit Date
          </button>
        )}
      </div>
      
      {!isEditing ? (
        <div className="mt-3">
          <p className="text-sm font-medium">Due: {new Date(deadline.due_date).toLocaleString()}</p>
          <p className="text-xs text-muted-foreground mt-1">Status: {deadline.confirmation_state}</p>
        </div>
      ) : (
        <form onSubmit={handleUpdate} className="mt-3 bg-muted/20 p-3 rounded border space-y-3">
          <div>
            <label className="text-xs font-medium text-muted-foreground">New Due Date</label>
            <input
              type="datetime-local"
              required
              value={newDueDate}
              onChange={(e) => setNewDueDate(e.target.value)}
              className="mt-1 block w-full rounded-md border border-input bg-background px-2 py-1 text-sm"
            />
          </div>
          <div>
            <label className="text-xs font-medium text-muted-foreground">Reason for Change (Required)</label>
            <input
              type="text"
              required
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              className="mt-1 block w-full rounded-md border border-input bg-background px-2 py-1 text-sm"
              placeholder="e.g. Judge granted extension"
            />
          </div>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setIsEditing(false)} className="text-xs px-3 py-1 border rounded hover:bg-muted">Cancel</button>
            <button type="submit" disabled={isPending || !reason} className="text-xs bg-primary text-primary-foreground px-3 py-1 rounded hover:bg-primary/90">
              {isPending ? 'Saving...' : 'Confirm Change'}
            </button>
          </div>
        </form>
      )}
    </article>
  );
}
