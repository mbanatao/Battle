'use client';

import { useState, useTransition } from 'react';
import { mockConnectCalendar, disconnectCalendar } from '@/app/actions/calendar-actions';

export function CalendarConnectionCard({ connection }: { connection: any }) {
  const [isPending, startTransition] = useTransition();

  const handleConnect = () => {
    startTransition(async () => {
      // In reality, this would redirect to OAuth. We mock it.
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
      <div className="flex items-center justify-between bg-muted/20 p-4 rounded-md border border-green-200">
        <div>
          <div className="flex items-center gap-2">
            <div className="w-2 h-2 rounded-full bg-green-500"></div>
            <span className="font-semibold text-sm">Connected</span>
          </div>
          <p className="text-xs text-muted-foreground mt-1">Syncing to: {connection.provider_account_id}</p>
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
        className="bg-[#0078D4] text-white px-4 py-2 rounded-md text-sm font-medium hover:bg-[#006cbd] transition-colors disabled:opacity-50"
      >
        {isPending ? 'Connecting...' : 'Connect Microsoft Account'}
      </button>
    </div>
  );
}
