'use client';

import { useState, useTransition } from 'react';
import { addChronologyEvent } from '@/app/actions/matter-actions';

export function MatterChronologyForm({ matterId }: { matterId: string }) {
  const [isPending, startTransition] = useTransition();
  const [occurredAt, setOccurredAt] = useState('');
  const [title, setTitle] = useState('');
  const [facts, setFacts] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    startTransition(async () => {
      const isoOccurredAt = new Date(occurredAt).toISOString();
      const res = await addChronologyEvent({ matterId, occurredAt: isoOccurredAt, title, facts });
      if (res.ok) {
        setTitle('');
        setFacts('');
        setOccurredAt('');
      } else {
        alert(res.message);
      }
    });
  };

  return (
    <form onSubmit={handleSubmit} className="grid gap-3 bg-muted/20 p-4 rounded border">
      <div>
        <label className="text-xs font-medium text-muted-foreground">Date of Event</label>
        <input
          type="datetime-local"
          required
          value={occurredAt}
          onChange={(e) => setOccurredAt(e.target.value)}
          className="mt-1 block w-full rounded-md border border-input bg-background px-3 py-1.5 text-sm"
        />
      </div>
      <div>
        <label className="text-xs font-medium text-muted-foreground">Title</label>
        <input
          type="text"
          required
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          className="mt-1 block w-full rounded-md border border-input bg-background px-3 py-1.5 text-sm"
          placeholder="e.g. Contract Signed"
        />
      </div>
      <div>
        <label className="text-xs font-medium text-muted-foreground">Facts / Description</label>
        <textarea
          required
          value={facts}
          onChange={(e) => setFacts(e.target.value)}
          className="mt-1 block w-full rounded-md border border-input bg-background px-3 py-1.5 text-sm h-16"
          placeholder="Describe what happened..."
        />
      </div>
      <div className="flex justify-end">
        <button
          type="submit"
          disabled={isPending || !title || !facts || !occurredAt}
          className="rounded-md bg-secondary px-4 py-2 text-xs font-medium text-secondary-foreground hover:bg-secondary/80 disabled:opacity-50"
        >
          {isPending ? 'Saving...' : 'Add Event'}
        </button>
      </div>
    </form>
  );
}
