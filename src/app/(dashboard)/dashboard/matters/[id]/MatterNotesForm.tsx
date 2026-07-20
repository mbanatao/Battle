'use client';

import { useState, useTransition } from 'react';
import { addMatterNote } from '@/app/actions/matter-actions';

export function MatterNotesForm({ matterId }: { matterId: string }) {
  const [isPending, startTransition] = useTransition();
  const [content, setContent] = useState('');
  const [visibility, setVisibility] = useState<'internal' | 'portal'>('internal');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    startTransition(async () => {
      const res = await addMatterNote({ matterId, content, visibility });
      if (res.ok) {
        setContent('');
      } else {
        alert(res.message);
      }
    });
  };

  return (
    <form onSubmit={handleSubmit} className="grid gap-3 bg-muted/20 p-4 rounded border">
      <div>
        <textarea
          required
          value={content}
          onChange={(e) => setContent(e.target.value)}
          className="mt-1 block w-full rounded-md border border-input bg-background px-3 py-2 text-sm h-24"
          placeholder="Add a new note..."
        />
      </div>
      <div className="flex justify-between items-center">
        <select
          value={visibility}
          onChange={(e: any) => setVisibility(e.target.value)}
          className="block rounded-md border border-input bg-background px-2 py-1 text-xs"
        >
          <option value="internal">Internal Only</option>
          <option value="portal">Visible to Client Portal</option>
        </select>
        <button
          type="submit"
          disabled={isPending || !content}
          className="rounded-md bg-secondary px-4 py-2 text-xs font-medium text-secondary-foreground hover:bg-secondary/80 disabled:opacity-50"
        >
          {isPending ? 'Saving...' : 'Add Note'}
        </button>
      </div>
    </form>
  );
}
