'use client';

import { useState, useTransition } from 'react';
import { requestSignature } from '@/app/actions/esign-actions';

export function RequestSignatureForm({ matterId, availableDocs }: { matterId: string, availableDocs: any[] }) {
  const [isPending, startTransition] = useTransition();
  const [docVersionId, setDocVersionId] = useState('');
  const [signerName, setSignerName] = useState('');
  const [signerEmail, setSignerEmail] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    startTransition(async () => {
      const res = await requestSignature({ 
        matterId, 
        documentVersionId: docVersionId,
        signerName,
        signerEmail
      });
      if (res.ok) {
        setDocVersionId('');
        setSignerName('');
        setSignerEmail('');
      } else {
        alert(res.message);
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
          onChange={(e) => setDocVersionId(e.target.value)}
          className="mt-1 block w-full rounded-md border border-input bg-background px-3 py-1.5 text-sm"
        >
          <option value="">Select a document...</option>
          {availableDocs.map(doc => (
            <option key={doc.id} value={doc.id}>{doc.documents?.title} - {doc.file_name}</option>
          ))}
        </select>
      </div>
      
      <div className="border-t pt-3 mt-2">
        <p className="text-xs font-semibold mb-2">Primary Signer</p>
        <div className="grid gap-3">
          <div>
            <label className="text-xs font-medium text-muted-foreground">Name</label>
            <input
              type="text"
              required
              value={signerName}
              onChange={(e) => setSignerName(e.target.value)}
              className="mt-1 block w-full rounded-md border border-input bg-background px-3 py-1.5 text-sm"
            />
          </div>
          <div>
            <label className="text-xs font-medium text-muted-foreground">Email</label>
            <input
              type="email"
              required
              value={signerEmail}
              onChange={(e) => setSignerEmail(e.target.value)}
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
