'use client';

import { useRef, useState, useTransition } from 'react';
import {
  createDocumentUploadSession,
  finalizeDocumentUpload,
} from '@/app/actions/vault-actions';
import { createClient } from '@/lib/supabase/client';
import {
  DOCUMENT_BUCKET,
  MAX_DOCUMENT_SIZE_BYTES,
} from '@/lib/validation/document-upload';

type FolderOption = {
  id: string;
  name: string;
};

export function UploadDocumentForm({
  matterId,
  folders,
}: {
  matterId: string;
  folders: FolderOption[];
}) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [title, setTitle] = useState('');
  const [folderId, setFolderId] = useState('');
  const [message, setMessage] = useState('');
  const [isError, setIsError] = useState(false);
  const [isPending, startTransition] = useTransition();

  const handleSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setMessage('');
    setIsError(false);

    const file = fileInputRef.current?.files?.[0];
    if (!file) {
      setIsError(true);
      setMessage('Choose a file to upload.');
      return;
    }
    if (file.size > MAX_DOCUMENT_SIZE_BYTES) {
      setIsError(true);
      setMessage('The file exceeds the 25 MB limit.');
      return;
    }

    startTransition(async () => {
      const sessionResult = await createDocumentUploadSession({
        matterId,
        folderId: folderId || undefined,
        title,
        fileName: file.name,
        mimeType: file.type || 'application/octet-stream',
        sizeBytes: file.size,
      });

      if (!sessionResult.ok || !sessionResult.session) {
        setIsError(true);
        setMessage(sessionResult.message ?? 'Unable to start the upload.');
        return;
      }

      const session = sessionResult.session;
      const supabase = createClient();
      const { error: uploadError } = await supabase.storage
        .from(DOCUMENT_BUCKET)
        .uploadToSignedUrl(session.storagePath, session.token, file, {
          contentType: session.mimeType,
          cacheControl: '0',
        });

      if (uploadError) {
        setIsError(true);
        setMessage(`The file could not be uploaded: ${uploadError.message}`);
        return;
      }

      const finalResult = await finalizeDocumentUpload({
        matterId: session.matterId,
        documentId: session.documentId,
        versionId: session.versionId,
        folderId: session.folderId,
        title: session.title,
        fileName: session.fileName,
        mimeType: session.mimeType,
        sizeBytes: session.sizeBytes,
        storagePath: session.storagePath,
      });

      if (!finalResult.ok) {
        setIsError(true);
        setMessage(finalResult.message ?? 'The upload could not be finalized.');
        return;
      }

      setMessage(finalResult.message ?? 'Document uploaded.');
      setTitle('');
      setFolderId('');
      if (fileInputRef.current) fileInputRef.current.value = '';
    });
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4 rounded-lg border border-border bg-card p-5 shadow-sm">
      <div>
        <h3 className="font-semibold">Upload a private document</h3>
        <p className="mt-1 text-xs text-muted-foreground">
          PDF, DOCX, JPG, PNG, or TXT up to 25 MB. New files remain quarantined until malware scanning is cleared.
        </p>
      </div>

      <label className="block text-sm font-medium">
        Document title
        <input
          required
          value={title}
          onChange={(event) => setTitle(event.target.value)}
          maxLength={300}
          className="mt-1 w-full rounded-md border border-input bg-background px-3 py-2"
          placeholder="Example: Signed engagement letter"
        />
      </label>

      <label className="block text-sm font-medium">
        Folder
        <select
          value={folderId}
          onChange={(event) => setFolderId(event.target.value)}
          className="mt-1 w-full rounded-md border border-input bg-background px-3 py-2"
        >
          <option value="">No folder</option>
          {folders.map((folder) => (
            <option key={folder.id} value={folder.id}>{folder.name}</option>
          ))}
        </select>
      </label>

      <label className="block text-sm font-medium">
        File
        <input
          ref={fileInputRef}
          required
          type="file"
          accept=".pdf,.docx,.jpg,.jpeg,.png,.txt,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document,image/jpeg,image/png,text/plain"
          className="mt-1 block w-full text-sm"
        />
      </label>

      <button
        type="submit"
        disabled={isPending}
        className="rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground disabled:opacity-50"
      >
        {isPending ? 'Securing upload...' : 'Upload document'}
      </button>

      {message ? (
        <p role="status" className={`text-sm ${isError ? 'text-destructive' : 'text-emerald-700'}`}>
          {message}
        </p>
      ) : null}
    </form>
  );
}
