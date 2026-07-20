'use client';

import { useState, useTransition } from 'react';
import { createEngagement } from '@/app/actions/engagement-actions';

export function CreateEngagementForm({ intakeId }: { intakeId: string }) {
  const [isPending, startTransition] = useTransition();
  const [engagementType, setEngagementType] = useState('Hourly Retainer');
  const [scopeOfWork, setScopeOfWork] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    startTransition(async () => {
      const res = await createEngagement({ intakeId, engagementType, scopeOfWork });
      if (!res.ok) {
        alert(res.message);
      }
    });
  };

  return (
    <form onSubmit={handleSubmit} className="grid gap-3">
      <div>
        <label className="text-xs font-medium text-muted-foreground">Engagement Type</label>
        <select
          required
          value={engagementType}
          onChange={(e) => setEngagementType(e.target.value)}
          className="mt-1 block w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
        >
          <option value="Hourly Retainer">Hourly Retainer</option>
          <option value="Fixed Fee">Fixed Fee</option>
          <option value="Contingency">Contingency</option>
          <option value="Pro Bono">Pro Bono</option>
        </select>
      </div>
      <div>
        <label className="text-xs font-medium text-muted-foreground">Scope of Work</label>
        <textarea
          required
          value={scopeOfWork}
          onChange={(e) => setScopeOfWork(e.target.value)}
          className="mt-1 block w-full rounded-md border border-input bg-background px-3 py-2 text-sm h-32"
          placeholder="Describe the agreed upon legal services..."
        />
      </div>
      <button
        type="submit"
        disabled={isPending || !scopeOfWork}
        className="mt-2 rounded-md bg-secondary px-4 py-2 text-sm font-medium text-secondary-foreground hover:bg-secondary/80 disabled:opacity-50"
      >
        {isPending ? 'Drafting...' : 'Draft Engagement'}
      </button>
    </form>
  );
}
