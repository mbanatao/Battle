'use client';

import { useTransition } from 'react';
import { disconnectCalendar, mockConnectCalendar } from '@/app/actions/calendar-actions';

type CalendarConnection = {
  provider_account_id: string;
};

export function CalendarConnectionCard({ connection }: { connection: CalendarConnection | null }) {
  const [isPending, startTransition] = useTransition();

  const handleConnect = () => {
    startTransition(async () => {
      await mockConnectCalendar();
    });
  };

  const handleDisconnect = () => {
    startTransition(async () => {
      await disconnectCalendar();
    });
  };

  if (connection) {
    return (
      <div className="flex items-center justify-between rounded-md border border-green-200 bg-muted/20 p-4">
        <div>
          <div className="flex items-center gap-2">
            <div className="h-2 w-2 rounded-full bg-green-500" />
            <span className="text-sm font-semibold">Connected</span>
          </div>
          <p className="mt-1 text-xs text-muted-foreground">Syncing to: {connection.provider_account_id}</p>
        </div>
        <button
          onClick={handleDisconnect}
          disabled={isPending}
          className="text-xs text-destructive hover:underline disabled:opacity-50"
        >
          {isPending ? 'Disconnecting...' : 'Disconnect'}
        </button>
      </div>
    );
  }

  return (
    <div className="flex justify-start">
      <button
        onClick={handleConnect}
        disabled={isPending}
        className="rounded-md bg-[#0078D4] px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-[#006cbd] disabled:opacity-50"
      >
        {isPending ? 'Connecting...' : 'Connect Microsoft Account'}
      </button>
    </div>
  );
}
