'use client';

import { useState, useTransition } from 'react';
import { createEvidence } from '@/app/actions/evidence-actions';

export function RecordEvidenceForm({ matterId }: { matterId: string }) {
  const [isPending, startTransition] = useTransition();
  const [identifier, setIdentifier] = useState('');
  const [description, setDescription] = useState('');
  const [source, setSource] = useState('');
  const [acquiredAt, setAcquiredAt] = useState('');
  const [location, setLocation] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    startTransition(async () => {
      const res = await createEvidence({ 
        matterId, 
        identifier, 
        description, 
        source, 
        acquiredAt: new Date(acquiredAt).toISOString(), 
        location 
      });
      if (res.ok) {
        setIdentifier('');
        setDescription('');
        setSource('');
        setAcquiredAt('');
        setLocation('');
      } else {
        alert(res.message);
      }
    });
  };

  return (
    <form onSubmit={handleSubmit} className="grid gap-4">
      <div>
        <label className="text-xs font-medium text-muted-foreground">Identifier</label>
        <input
          type="text"
          required
          value={identifier}
          onChange={(e) => setIdentifier(e.target.value)}
          className="mt-1 block w-full rounded-md border border-input bg-background px-3 py-1.5 text-sm"
          placeholder="e.g. Ex. A, HD-001"
        />
      </div>
      <div>
        <label className="text-xs font-medium text-muted-foreground">Description</label>
        <textarea
          required
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          className="mt-1 block w-full rounded-md border border-input bg-background px-3 py-1.5 text-sm h-16"
        />
      </div>
      <div>
        <label className="text-xs font-medium text-muted-foreground">Source</label>
        <input
          type="text"
          required
          value={source}
          onChange={(e) => setSource(e.target.value)}
          className="mt-1 block w-full rounded-md border border-input bg-background px-3 py-1.5 text-sm"
          placeholder="e.g. Client, Subpoena"
        />
      </div>
      <div>
        <label className="text-xs font-medium text-muted-foreground">Date Acquired</label>
        <input
          type="datetime-local"
          required
          value={acquiredAt}
          onChange={(e) => setAcquiredAt(e.target.value)}
          className="mt-1 block w-full rounded-md border border-input bg-background px-3 py-1.5 text-sm"
        />
      </div>
      <div>
        <label className="text-xs font-medium text-muted-foreground">Current Location</label>
        <input
          type="text"
          value={location}
          onChange={(e) => setLocation(e.target.value)}
          className="mt-1 block w-full rounded-md border border-input bg-background px-3 py-1.5 text-sm"
          placeholder="e.g. Safe 2, Digital Vault"
        />
      </div>
      <button
        type="submit"
        disabled={isPending || !identifier || !description || !source || !acquiredAt}
        className="mt-2 w-full rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:bg-primary/90 disabled:opacity-50"
      >
        {isPending ? 'Recording...' : 'Log Evidence'}
      </button>
    </form>
  );
}
