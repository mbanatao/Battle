'use client';

import { useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { convertIntakeToMatter } from '@/app/actions/engagement-actions';

type LawyerOption = {
  user_id: string;
  profiles: { display_name: string | null } | null;
};

type ClientOption = {
  contact_id: string;
  display_name: string | null;
};

export function ConvertMatterForm({
  intakeId,
  lawyers,
  clients,
  defaultTitle,
}: {
  intakeId: string;
  lawyers: LawyerOption[];
  clients: ClientOption[];
  defaultTitle: string;
}) {
  const [isPending, startTransition] = useTransition();
  const router = useRouter();
  const [matterNumber, setMatterNumber] = useState('');
  const [title, setTitle] = useState(defaultTitle);
  const [responsibleLawyerId, setResponsibleLawyerId] = useState('');
  const [clientContactId, setClientContactId] = useState(clients[0]?.contact_id || '');

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    startTransition(async () => {
      const result = await convertIntakeToMatter({
        intakeId,
        matterNumber,
        title,
        responsibleLawyerId,
        clientContactId,
      });
      if (result.ok) {
        router.refresh();
      } else {
        alert(result.message);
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
          onChange={(event) => setMatterNumber(event.target.value)}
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
          onChange={(event) => setTitle(event.target.value)}
          className="mt-1 block w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
          placeholder="e.g. Smith vs Jones"
        />
      </div>
      <div>
        <label className="text-xs font-medium text-muted-foreground">Primary Client</label>
        <select
          required
          value={clientContactId}
          onChange={(event) => setClientContactId(event.target.value)}
          className="mt-1 block w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
        >
          <option value="" disabled>Select a client...</option>
          {clients.map((client) => (
            <option key={client.contact_id} value={client.contact_id}>
              {client.display_name || 'Unnamed client'}
            </option>
          ))}
        </select>
      </div>
      <div>
        <label className="text-xs font-medium text-muted-foreground">Responsible Lawyer</label>
        <select
          required
          value={responsibleLawyerId}
          onChange={(event) => setResponsibleLawyerId(event.target.value)}
          className="mt-1 block w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
        >
          <option value="" disabled>Select a lawyer...</option>
          {lawyers.map((lawyer) => (
            <option key={lawyer.user_id} value={lawyer.user_id}>
              {lawyer.profiles?.display_name || 'Unknown Lawyer'}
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
