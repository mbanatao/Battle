'use client';

import { useState, useTransition } from 'react';
import { addMatterNote } from '@/app/actions/matter-actions';

type NoteVisibility = 'internal' | 'portal';

export function MatterNotesForm({ matterId }: { matterId: string }) {
  const [isPending, startTransition] = useTransition();
  const [content, setContent] = useState('');
  const [visibility, setVisibility] = useState<NoteVisibility>('internal');

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    startTransition(async () => {
      const result = await addMatterNote({ matterId, content, visibility });
      if (result.ok) {
        setContent('');
      } else {
        alert(result.message);
      }
    });
  };

  return (
    <form onSubmit={handleSubmit} className="grid gap-3 rounded border bg-muted/20 p-4">
      <div>
        <textarea
          required
          value={content}
          onChange={(event) => setContent(event.target.value)}
          className="mt-1 h-24 block w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
          placeholder="Add a new note..."
        />
      </div>
      <div className="flex items-center justify-between">
        <select
          value={visibility}
          onChange={(event) => setVisibility(event.target.value as NoteVisibility)}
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
