'use client';

import { useState, useTransition } from 'react';
import { getDocumentDownloadUrl } from '@/app/actions/vault-actions';

export function DocumentDownloadButton({
  matterId,
  versionId,
  available,
}: {
  matterId: string;
  versionId: string;
  available: boolean;
}) {
  const [isPending, startTransition] = useTransition();
  const [message, setMessage] = useState('');

  const handleDownload = () => {
    setMessage('');
    startTransition(async () => {
      const result = await getDocumentDownloadUrl({ matterId, versionId });
      if (!result.ok || !result.url) {
        setMessage(result.message ?? 'Download is unavailable.');
        return;
      }
      window.location.assign(result.url);
    });
  };

  return (
    <div className="flex flex-col items-end gap-1">
      <button
        type="button"
        onClick={handleDownload}
        disabled={!available || isPending}
        className="text-xs font-medium text-primary hover:underline disabled:cursor-not-allowed disabled:text-muted-foreground disabled:no-underline"
      >
        {isPending ? 'Preparing...' : available ? 'Download' : 'Quarantined'}
      </button>
      {message ? <span className="max-w-56 text-right text-[10px] text-destructive">{message}</span> : null}
    </div>
  );
}
