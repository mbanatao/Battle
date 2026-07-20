'use client';

import { useState, useTransition } from 'react';
import { requestSignature } from '@/app/actions/esign-actions';

type AvailableDocument = {
  id: string;
  file_name: string;
  documents: { title: string | null } | null;
};

export function RequestSignatureForm({ matterId, availableDocs }: { matterId: string; availableDocs: AvailableDocument[] }) {
  const [isPending, startTransition] = useTransition();
  const [docVersionId, setDocVersionId] = useState('');
  const [signerName, setSignerName] = useState('');
  const [signerEmail, setSignerEmail] = useState('');

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    startTransition(async () => {
      const result = await requestSignature({
        matterId,
        documentVersionId: docVersionId,
        signerName,
        signerEmail,
      });
      if (result.ok) {
        setDocVersionId('');
        setSignerName('');
        setSignerEmail('');
      } else {
        alert(result.message);
      }
    });
  };

  return (
    <form onSubmit={handleSubmit} className="grid gap-3">
      <div>
        <label className="text-xs font-medium text-muted-foreground">Document to Sign</label>
        <select
          required
          value={docVersionId}
          onChange={(event) => setDocVersionId(event.target.value)}
          className="mt-1 block w-full rounded-md border border-input bg-background px-3 py-1.5 text-sm"
        >
          <option value="">Select a document...</option>
          {availableDocs.map((document) => (
            <option key={document.id} value={document.id}>
              {document.documents?.title || 'Untitled document'} - {document.file_name}
            </option>
          ))}
        </select>
      </div>

      <div className="mt-2 border-t pt-3">
        <p className="mb-2 text-xs font-semibold">Primary Signer</p>
        <div className="grid gap-3">
          <div>
            <label className="text-xs font-medium text-muted-foreground">Name</label>
            <input
              type="text"
              required
              value={signerName}
              onChange={(event) => setSignerName(event.target.value)}
              className="mt-1 block w-full rounded-md border border-input bg-background px-3 py-1.5 text-sm"
            />
          </div>
          <div>
            <label className="text-xs font-medium text-muted-foreground">Email</label>
            <input
              type="email"
              required
              value={signerEmail}
              onChange={(event) => setSignerEmail(event.target.value)}
              className="mt-1 block w-full rounded-md border border-input bg-background px-3 py-1.5 text-sm"
            />
          </div>
        </div>
      </div>

      <button
        type="submit"
        disabled={isPending || !docVersionId || !signerName || !signerEmail}
        className="mt-2 rounded-md bg-[#005CB9] px-4 py-2 text-sm font-medium text-white hover:bg-[#004e9e] disabled:opacity-50"
      >
        {isPending ? 'Sending...' : 'Send via DocuSign'}
      </button>
    </form>
  );
}
