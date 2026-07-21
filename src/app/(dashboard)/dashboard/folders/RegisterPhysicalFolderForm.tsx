'use client';

import { useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { registerPhysicalFolder } from '@/app/actions/physical-folder-actions';

export interface FolderMatterOption {
  id: string;
  matter_number: string;
  title: string;
}

export function RegisterPhysicalFolderForm({ matters }: { matters: FolderMatterOption[] }) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [message, setMessage] = useState<string | null>(null);
  const [matterId, setMatterId] = useState(matters[0]?.id ?? '');
  const [folderCode, setFolderCode] = useState('');
  const [volumeNumber, setVolumeNumber] = useState(1);
  const [cabinet, setCabinet] = useState('');
  const [drawer, setDrawer] = useState('');
  const [shelf, setShelf] = useState('');
  const [note, setNote] = useState('');

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setMessage(null);

    startTransition(async () => {
      const result = await registerPhysicalFolder({
        matterId,
        folderCode,
        volumeNumber,
        cabinet,
        drawer: drawer || undefined,
        shelf: shelf || undefined,
        note: note || undefined,
      });

      if (!result.ok) {
        setMessage(result.message);
        return;
      }

      router.push(`/dashboard/folders/${result.folderId}`);
      router.refresh();
    });
  }

  if (matters.length === 0) {
    return (
      <div className="border border-dashed border-border bg-muted/20 p-5 text-sm leading-6 text-muted-foreground">
        No accessible matter is ready for a physical folder. Open or assign the matter first.
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-5" aria-label="Register physical folder">
      <div className="grid gap-4 md:grid-cols-2">
        <label className="space-y-2 text-sm font-medium md:col-span-2">
          <span>Matter</span>
          <select
            value={matterId}
            onChange={(event) => setMatterId(event.target.value)}
            className="w-full rounded-md border border-input bg-background px-3 py-3"
            required
          >
            {matters.map((matter) => (
              <option key={matter.id} value={matter.id}>
                {matter.matter_number} — {matter.title}
              </option>
            ))}
          </select>
        </label>

        <label className="space-y-2 text-sm font-medium">
          <span>Folder code</span>
          <input
            value={folderCode}
            onChange={(event) => setFolderCode(event.target.value.toUpperCase())}
            placeholder="MAT-2026-001-V1"
            pattern="[A-Z0-9][A-Z0-9._-]{2,63}"
            className="w-full rounded-md border border-input bg-background px-3 py-3 uppercase"
            required
          />
          <span className="block text-xs font-normal leading-5 text-muted-foreground">
            Use the code printed on the paper folder. Capital letters, numbers and dashes work best.
          </span>
        </label>

        <label className="space-y-2 text-sm font-medium">
          <span>Volume number</span>
          <input
            type="number"
            min={1}
            max={999}
            value={volumeNumber}
            onChange={(event) => setVolumeNumber(Number(event.target.value))}
            className="w-full rounded-md border border-input bg-background px-3 py-3"
            required
          />
        </label>

        <label className="space-y-2 text-sm font-medium">
          <span>Cabinet</span>
          <input
            value={cabinet}
            onChange={(event) => setCabinet(event.target.value)}
            placeholder="Cabinet A"
            className="w-full rounded-md border border-input bg-background px-3 py-3"
            required
          />
        </label>

        <label className="space-y-2 text-sm font-medium">
          <span>Drawer</span>
          <input
            value={drawer}
            onChange={(event) => setDrawer(event.target.value)}
            placeholder="Drawer 2"
            className="w-full rounded-md border border-input bg-background px-3 py-3"
          />
        </label>

        <label className="space-y-2 text-sm font-medium">
          <span>Shelf or section</span>
          <input
            value={shelf}
            onChange={(event) => setShelf(event.target.value)}
            placeholder="Civil cases"
            className="w-full rounded-md border border-input bg-background px-3 py-3"
          />
        </label>

        <label className="space-y-2 text-sm font-medium md:col-span-2">
          <span>Registration note</span>
          <textarea
            value={note}
            onChange={(event) => setNote(event.target.value)}
            rows={3}
            maxLength={2000}
            placeholder="Optional note about the paper file or label."
            className="w-full rounded-md border border-input bg-background px-3 py-3"
          />
        </label>
      </div>

      {message ? (
        <div className="border border-destructive/40 bg-destructive/10 px-4 py-3 text-sm text-destructive" role="alert">
          {message}
        </div>
      ) : null}

      <button
        type="submit"
        disabled={isPending || !matterId || !folderCode || !cabinet}
        className="min-h-12 rounded-md bg-primary px-5 py-3 font-semibold text-primary-foreground hover:bg-primary/90 disabled:cursor-not-allowed disabled:opacity-50"
      >
        {isPending ? 'Registering folder…' : 'Register physical folder'}
      </button>
    </form>
  );
}
