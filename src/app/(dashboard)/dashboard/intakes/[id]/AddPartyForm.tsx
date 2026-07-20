'use client';

import { useState, useTransition } from 'react';
import { addIntakeParty } from '@/app/actions/intake-actions';

export function AddPartyForm({ intakeId }: { intakeId: string }) {
  const [isPending, startTransition] = useTransition();
  const [name, setName] = useState('');
  const [role, setRole] = useState('Client');
  const [isAdverse, setIsAdverse] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    startTransition(async () => {
      const res = await addIntakeParty({ intakeId, contactName: name, role, isAdverse });
      if (res.ok) {
        setName('');
        setRole('Client');
        setIsAdverse(false);
      } else {
        alert(res.message);
      }
    });
  };

  return (
    <form onSubmit={handleSubmit} className="mt-4 border-t border-border pt-4">
      <h4 className="mb-3 text-sm font-semibold">Add Party</h4>
      <div className="grid gap-3">
        <div>
          <label className="text-xs font-medium text-muted-foreground">Contact Name</label>
          <input
            type="text"
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="mt-1 block w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
            placeholder="John Doe"
          />
        </div>
        <div className="flex gap-3">
          <div className="flex-1">
            <label className="text-xs font-medium text-muted-foreground">Role</label>
            <input
              type="text"
              required
              value={role}
              onChange={(e) => setRole(e.target.value)}
              className="mt-1 block w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
              placeholder="e.g. Client, Officer, Spouse"
            />
          </div>
          <div className="flex items-center pt-5">
            <label className="flex items-center gap-2 text-sm">
              <input
                type="checkbox"
                checked={isAdverse}
                onChange={(e) => setIsAdverse(e.target.checked)}
                className="rounded border-input"
              />
              Adverse?
            </label>
          </div>
        </div>
        <button
          type="submit"
          disabled={isPending || !name}
          className="mt-2 rounded-md bg-secondary px-4 py-2 text-sm font-medium text-secondary-foreground hover:bg-secondary/80 disabled:opacity-50"
        >
          {isPending ? 'Adding...' : 'Add Party'}
        </button>
      </div>
    </form>
  );
}
