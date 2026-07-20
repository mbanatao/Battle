'use client';

import { useState, useTransition } from 'react';
import { createFolder } from '@/app/actions/vault-actions';

export function CreateFolderForm({ matterId }: { matterId: string }) {
  const [isPending, startTransition] = useTransition();
  const [name, setName] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    startTransition(async () => {
      const res = await createFolder({ matterId, name });
      if (res.ok) {
        setName('');
      } else {
        alert(res.message);
      }
    });
  };

  return (
    <form onSubmit={handleSubmit} className="flex gap-2">
      <input
        type="text"
        required
        value={name}
        onChange={(e) => setName(e.target.value)}
        className="flex-1 rounded-md border border-input bg-background px-2 py-1 text-sm"
        placeholder="New Folder"
      />
      <button
        type="submit"
        disabled={isPending || !name}
        className="rounded-md bg-secondary px-3 py-1 text-sm font-medium text-secondary-foreground hover:bg-secondary/80 disabled:opacity-50"
      >
        {isPending ? '...' : '+'}
      </button>
    </form>
  );
}
