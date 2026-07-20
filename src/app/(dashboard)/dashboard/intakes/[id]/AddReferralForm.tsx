'use client';

import { useState, useTransition } from 'react';
import { setReferralAttribution } from '@/app/actions/intake-actions';

export function AddReferralForm({ intakeId }: { intakeId: string }) {
  const [isPending, startTransition] = useTransition();
  const [channel, setChannel] = useState('direct');
  const [provenance, setProvenance] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    startTransition(async () => {
      const res = await setReferralAttribution({ intakeId, channel, provenance });
      if (res.ok) {
        setChannel('direct');
        setProvenance('');
      } else {
        alert(res.message);
      }
    });
  };

  return (
    <form onSubmit={handleSubmit} className="mt-4">
      <h4 className="mb-3 text-sm font-semibold">Set Referral Attribution</h4>
      <div className="grid gap-3">
        <div>
          <label className="text-xs font-medium text-muted-foreground">Channel</label>
          <select
            value={channel}
            onChange={(e) => setChannel(e.target.value)}
            className="mt-1 block w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
          >
            <option value="direct">Direct / Walk-in</option>
            <option value="website">Website</option>
            <option value="phone">Phone / Cold Call</option>
            <option value="referral">Referral / Introducer</option>
            <option value="other">Other</option>
          </select>
        </div>
        <div>
          <label className="text-xs font-medium text-muted-foreground">Provenance / Note (Optional)</label>
          <input
            type="text"
            value={provenance}
            onChange={(e) => setProvenance(e.target.value)}
            className="mt-1 block w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
            placeholder="E.g. Introduced by Atty. Batalla"
          />
        </div>
        <button
          type="submit"
          disabled={isPending}
          className="mt-2 rounded-md bg-secondary px-4 py-2 text-sm font-medium text-secondary-foreground hover:bg-secondary/80 disabled:opacity-50"
        >
          {isPending ? 'Saving...' : 'Set Referral'}
        </button>
      </div>
    </form>
  );
}
