'use client';

import { useMemo, useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { movePhysicalFolder } from '@/app/actions/physical-folder-actions';
import {
  allowedPhysicalFolderActions,
  physicalFolderActionLabels,
  type PhysicalFolderMovementAction,
  type PhysicalFolderStatus,
} from '@/lib/validation/physical-folder';

function tomorrowAtFive(): string {
  const date = new Date();
  date.setDate(date.getDate() + 1);
  date.setHours(17, 0, 0, 0);
  const offset = date.getTimezoneOffset();
  const local = new Date(date.getTime() - offset * 60_000);
  return local.toISOString().slice(0, 16);
}

export function PhysicalFolderMovementForm({
  folderId,
  matterId,
  status,
  cabinet: currentCabinet,
  drawer: currentDrawer,
  shelf: currentShelf,
}: {
  folderId: string;
  matterId: string;
  status: PhysicalFolderStatus;
  cabinet: string;
  drawer: string | null;
  shelf: string | null;
}) {
  const router = useRouter();
  const actions = useMemo(() => allowedPhysicalFolderActions(status), [status]);
  const [isPending, startTransition] = useTransition();
  const [action, setAction] = useState<PhysicalFolderMovementAction | ''>(actions[0] ?? '');
  const [cabinet, setCabinet] = useState(currentCabinet);
  const [drawer, setDrawer] = useState(currentDrawer ?? '');
  const [shelf, setShelf] = useState(currentShelf ?? '');
  const [holderName, setHolderName] = useState('');
  const [expectedReturnAt, setExpectedReturnAt] = useState(tomorrowAtFive());
  const [note, setNote] = useState('');
  const [message, setMessage] = useState<string | null>(null);

  if (actions.length === 0) {
    return (
      <div className="border border-dashed border-border bg-muted/20 p-5 text-sm leading-6 text-muted-foreground">
        This folder is archived. Its movement history remains available, but no further movement can be recorded.
      </div>
    );
  }

  const needsLocation = action === 'relocated' || action === 'returned' || action === 'found';
  const needsCheckout = action === 'checked_out';

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!action) return;
    setMessage(null);

    startTransition(async () => {
      const result = await movePhysicalFolder({
        folderId,
        matterId,
        action,
        cabinet: needsLocation ? cabinet : undefined,
        drawer: needsLocation ? drawer : undefined,
        shelf: needsLocation ? shelf : undefined,
        holderName: needsCheckout ? holderName : undefined,
        expectedReturnAt: needsCheckout
          ? new Date(expectedReturnAt).toISOString()
          : undefined,
        note: note || undefined,
      });

      setMessage(result.message);
      if (result.ok) {
        router.refresh();
      }
    });
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-5" aria-label="Record folder movement">
      <label className="block space-y-2 text-sm font-medium">
        <span>What happened?</span>
        <select
          value={action}
          onChange={(event) => setAction(event.target.value as PhysicalFolderMovementAction)}
          className="w-full rounded-md border border-input bg-background px-3 py-3"
          required
        >
          {actions.map((availableAction) => (
            <option key={availableAction} value={availableAction}>
              {physicalFolderActionLabels[availableAction]}
            </option>
          ))}
        </select>
      </label>

      {needsLocation ? (
        <div className="grid gap-4 md:grid-cols-3">
          <label className="space-y-2 text-sm font-medium">
            <span>Cabinet</span>
            <input
              value={cabinet}
              onChange={(event) => setCabinet(event.target.value)}
              className="w-full rounded-md border border-input bg-background px-3 py-3"
              required
            />
          </label>
          <label className="space-y-2 text-sm font-medium">
            <span>Drawer</span>
            <input
              value={drawer}
              onChange={(event) => setDrawer(event.target.value)}
              className="w-full rounded-md border border-input bg-background px-3 py-3"
            />
          </label>
          <label className="space-y-2 text-sm font-medium">
            <span>Shelf or section</span>
            <input
              value={shelf}
              onChange={(event) => setShelf(event.target.value)}
              className="w-full rounded-md border border-input bg-background px-3 py-3"
            />
          </label>
        </div>
      ) : null}

      {needsCheckout ? (
        <div className="grid gap-4 md:grid-cols-2">
          <label className="space-y-2 text-sm font-medium">
            <span>Current holder</span>
            <input
              value={holderName}
              onChange={(event) => setHolderName(event.target.value)}
              placeholder="Name of attorney or staff member"
              className="w-full rounded-md border border-input bg-background px-3 py-3"
              required
            />
          </label>
          <label className="space-y-2 text-sm font-medium">
            <span>Expected return</span>
            <input
              type="datetime-local"
              value={expectedReturnAt}
              onChange={(event) => setExpectedReturnAt(event.target.value)}
              className="w-full rounded-md border border-input bg-background px-3 py-3"
              required
            />
          </label>
        </div>
      ) : null}

      <label className="block space-y-2 text-sm font-medium">
        <span>Movement note</span>
        <textarea
          value={note}
          onChange={(event) => setNote(event.target.value)}
          rows={3}
          maxLength={2000}
          placeholder="Reason, destination, hearing, receiving person or other useful detail."
          className="w-full rounded-md border border-input bg-background px-3 py-3"
        />
      </label>

      {message ? (
        <div className="border border-border bg-muted/30 px-4 py-3 text-sm" role="status">
          {message}
        </div>
      ) : null}

      <button
        type="submit"
        disabled={isPending || !action || (needsCheckout && (!holderName || !expectedReturnAt))}
        className="min-h-12 rounded-md bg-primary px-5 py-3 font-semibold text-primary-foreground hover:bg-primary/90 disabled:cursor-not-allowed disabled:opacity-50"
      >
        {isPending ? 'Saving movement…' : 'Record movement'}
      </button>
    </form>
  );
}
