'use client';

import { useState, useTransition } from 'react';
import { convertIntakeToMatter } from '@/app/actions/engagement-actions';
import { useRouter } from 'next/navigation';

export function ConvertMatterForm({ 
  intakeId, 
  lawyers,
  clients,
  defaultTitle
}: { 
  intakeId: string, 
  lawyers: any[],
  clients: any[],
  defaultTitle: string
}) {
  const [isPending, startTransition] = useTransition();
  const router = useRouter();
  
  const [matterNumber, setMatterNumber] = useState('');
  const [title, setTitle] = useState(defaultTitle);
  const [responsibleLawyerId, setResponsibleLawyerId] = useState('');
  const [clientContactId, setClientContactId] = useState(clients[0]?.contact_id || '');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    startTransition(async () => {
      const res = await convertIntakeToMatter({ 
        intakeId, 
        matterNumber,
        title,
        responsibleLawyerId,
        clientContactId
      });
      if (res.ok) {
        // Optional: wait a moment or just let the redirect happen.
        // It's handled by server action revalidatePath, but we can also push here.
        // Wait, convertIntakeToMatter returns matterId, but page.tsx will render the success block.
        router.refresh();
      } else {
        alert(res.message);
      }
    });
  };

  return (
    <form onSubmit={handleSubmit} className="grid gap-3">
      <div>
        <label className="text-xs font-medium text-muted-foreground">Matter Number</label>
        <input
          type="text"
          required
          value={matterNumber}
          onChange={(e) => setMatterNumber(e.target.value)}
          className="mt-1 block w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
          placeholder="e.g. 2026-0001"
        />
      </div>
      <div>
        <label className="text-xs font-medium text-muted-foreground">Matter Title</label>
        <input
          type="text"
          required
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          className="mt-1 block w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
          placeholder="e.g. Smith vs Jones"
        />
      </div>
      <div>
        <label className="text-xs font-medium text-muted-foreground">Primary Client</label>
        <select
          required
          value={clientContactId}
          onChange={(e) => setClientContactId(e.target.value)}
          className="mt-1 block w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
        >
          <option value="" disabled>Select a client...</option>
          {clients.map((c: any) => (
            <option key={c.contact_id} value={c.contact_id}>
              {c.display_name}
            </option>
          ))}
        </select>
      </div>
      <div>
        <label className="text-xs font-medium text-muted-foreground">Responsible Lawyer</label>
        <select
          required
          value={responsibleLawyerId}
          onChange={(e) => setResponsibleLawyerId(e.target.value)}
          className="mt-1 block w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
        >
          <option value="" disabled>Select a lawyer...</option>
          {lawyers.map((l: any) => (
            <option key={l.user_id} value={l.user_id}>
              {l.profiles?.display_name || 'Unknown Lawyer'}
            </option>
          ))}
        </select>
      </div>
      <button
        type="submit"
        disabled={isPending || !matterNumber || !title || !responsibleLawyerId || !clientContactId}
        className="mt-2 rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:bg-primary/90 disabled:opacity-50"
      >
        {isPending ? 'Converting...' : 'Open Matter'}
      </button>
    </form>
  );
}
