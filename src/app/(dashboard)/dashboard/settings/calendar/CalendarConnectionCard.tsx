'use client';

import { useState, useTransition } from 'react';
import { disconnectCalendar } from '@/app/actions/calendar-actions';

type CalendarConnection = {
  provider_account_id: string;
};

export function CalendarConnectionCard({ connection }: { connection: CalendarConnection | null }) {
  const [isPending, startTransition] = useTransition();
  const [message, setMessage] = useState('');

  const handleDisconnect = () => {
    setMessage('');
    startTransition(async () => {
      const result = await disconnectCalendar();
      if (!result.ok) {
        setMessage(result.message ?? 'Failed to remove the connection record.');
      }
    });
  };

  if (connection) {
    return (
      <div className="rounded-md border border-amber-300 bg-amber-50 p-4 text-amber-950">
        <div className="flex items-start justify-between gap-4">
          <div>
            <div className="flex items-center gap-2">
              <div className="h-2 w-2 rounded-full bg-amber-500" />
              <span className="text-sm font-semibold">Demo record — not connected</span>
            </div>
            <p className="mt-2 text-xs">
              This record does not represent a live Microsoft connection and no calendar events are being synced.
            </p>
            <p className="mt-1 text-xs opacity-80">Recorded account: {connection.provider_account_id}</p>
          </div>
          <button
            onClick={handleDisconnect}
            disabled={isPending}
            className="shrink-0 text-xs font-medium text-destructive hover:underline disabled:opacity-50"
          >
            {isPending ? 'Removing...' : 'Remove demo record'}
          </button>
        </div>
        {message ? <p className="mt-3 text-xs font-medium text-destructive">{message}</p> : null}
      </div>
    );
  }

  return (
    <div className="rounded-md border border-amber-300 bg-amber-50 p-4 text-amber-950">
      <p className="text-sm font-semibold">Microsoft Calendar is not connected</p>
      <p className="mt-1 text-xs">
        Live OAuth and calendar synchronization have not been implemented. BatallaOS will not create a connection or claim that an event was synced.
      </p>
      <button
        type="button"
        disabled
        className="mt-4 rounded-md bg-muted px-4 py-2 text-sm font-medium text-muted-foreground opacity-70"
      >
        Connect Microsoft Account — Not available
      </button>
    </div>
  );
}
