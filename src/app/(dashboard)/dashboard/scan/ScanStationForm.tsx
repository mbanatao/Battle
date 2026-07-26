'use client';

import { useEffect, useMemo, useRef, useState, useTransition } from 'react';
import {
  checkDocumentCaptureDuplicate,
  createDocumentCaptureSession,
  finalizeDocumentCapture,
} from '@/app/actions/scan-actions';
import { createClient } from '@/lib/supabase/client';
import {
  documentCaptureClassificationLabels,
  type DocumentCaptureClassification,
} from '@/lib/validation/document-capture';
import {
  DOCUMENT_BUCKET,
  MAX_DOCUMENT_SIZE_BYTES,
} from '@/lib/validation/document-upload';

export type ScanMatterOption = {
  id: string;
  matter_number: string;
  title: string;
};

export type ScanFolderOption = {
  id: string;
  matter_id: string;
  name: string;
};

type DuplicateDocument = {
  versionId: string;
  documentId: string;
  fileName: string;
  title: string;
  createdAt: string;
};

type SavedCapture = {
  sessionId: string;
  fingerprint: string;
};

type CaptureSource = 'camera' | 'file';

const SAVED_CAPTURE_KEY = 'battle.assisted-scan-session';

async function sha256Hex(file: File): Promise<string> {
  const bytes = await file.arrayBuffer();
  const digest = await crypto.subtle.digest('SHA-256', bytes);
  return Array.from(new Uint8Array(digest))
    .map((byte) => byte.toString(16).padStart(2, '0'))
    .join('');
}

function captureFingerprint(input: {
  matterId: string;
  folderId: string;
  title: string;
  classification: string;
  file: File;
}): string {
  return JSON.stringify([
    input.matterId,
    input.folderId,
    input.title.trim(),
    input.classification,
    input.file.name,
    input.file.type,
    input.file.size,
    input.file.lastModified,
  ]);
}

function getOrCreateSessionId(fingerprint: string): string {
  try {
    const saved = JSON.parse(sessionStorage.getItem(SAVED_CAPTURE_KEY) ?? 'null') as SavedCapture | null;
    if (saved?.fingerprint === fingerprint && saved.sessionId) return saved.sessionId;
  } catch {
    sessionStorage.removeItem(SAVED_CAPTURE_KEY);
  }

  const sessionId = crypto.randomUUID();
  sessionStorage.setItem(SAVED_CAPTURE_KEY, JSON.stringify({ sessionId, fingerprint }));
  return sessionId;
}

export function ScanStationForm({
  matters,
  folders,
}: {
  matters: ScanMatterOption[];
  folders: ScanFolderOption[];
}) {
  const cameraInputRef = useRef<HTMLInputElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [matterId, setMatterId] = useState(matters[0]?.id ?? '');
  const [folderId, setFolderId] = useState('');
  const [title, setTitle] = useState('');
  const [classification, setClassification] = useState<DocumentCaptureClassification>('confidential');
  const [matterConfirmed, setMatterConfirmed] = useState(false);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [textPreview, setTextPreview] = useState<string | null>(null);
  const [duplicates, setDuplicates] = useState<DuplicateDocument[]>([]);
  const [duplicateAcknowledged, setDuplicateAcknowledged] = useState(false);
  const [readySessionId, setReadySessionId] = useState<string | null>(null);
  const [message, setMessage] = useState('');
  const [isError, setIsError] = useState(false);
  const [step, setStep] = useState('Waiting for a paper document.');
  const [isPending, startTransition] = useTransition();

  const selectedMatter = matters.find((matter) => matter.id === matterId) ?? null;
  const availableFolders = useMemo(
    () => folders.filter((folder) => folder.matter_id === matterId),
    [folders, matterId],
  );

  useEffect(() => {
    setFolderId('');
    setMatterConfirmed(false);
    setDuplicates([]);
    setDuplicateAcknowledged(false);
    setReadySessionId(null);
  }, [matterId]);

  useEffect(() => () => {
    if (previewUrl) URL.revokeObjectURL(previewUrl);
  }, [previewUrl]);

  async function handleFileSelection(file: File | null, source: CaptureSource) {
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    setPreviewUrl(null);
    setTextPreview(null);
    setSelectedFile(file);
    setDuplicates([]);
    setDuplicateAcknowledged(false);
    setReadySessionId(null);
    setMessage('');

    if (source === 'camera' && fileInputRef.current) {
      fileInputRef.current.value = '';
    }
    if (source === 'file' && cameraInputRef.current) {
      cameraInputRef.current.value = '';
    }

    if (!file) {
      setStep('Waiting for a paper document.');
      return;
    }

    if (!title) {
      setTitle(
        source === 'camera'
          ? `Paper document photo — ${new Date().toLocaleDateString('en-PH')}`
          : file.name.replace(/\.[^.]+$/, '').replace(/[_-]+/g, ' '),
      );
    }
    if (file.type === 'application/pdf' || file.type.startsWith('image/')) {
      setPreviewUrl(URL.createObjectURL(file));
    } else if (file.type === 'text/plain') {
      setTextPreview((await file.text()).slice(0, 4000));
    }
    setStep(
      source === 'camera'
        ? 'Review the document photo and confirm the paper folder before upload.'
        : 'Preview the file and confirm the paper folder before upload.',
    );
  }

  function resetCapture() {
    sessionStorage.removeItem(SAVED_CAPTURE_KEY);
    setTitle('');
    setFolderId('');
    setMatterConfirmed(false);
    setSelectedFile(null);
    setDuplicates([]);
    setDuplicateAcknowledged(false);
    setReadySessionId(null);
    setMessage('');
    setIsError(false);
    setStep('Waiting for a paper document.');
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    setPreviewUrl(null);
    setTextPreview(null);
    if (cameraInputRef.current) cameraInputRef.current.value = '';
    if (fileInputRef.current) fileInputRef.current.value = '';
  }

  async function finishExistingSession(sessionId: string) {
    const finalResult = await finalizeDocumentCapture({
      sessionId,
      duplicateAcknowledged,
    });

    if (!finalResult.ok) {
      setIsError(true);
      setMessage(finalResult.message ?? 'The scan could not be finalized.');
      if ('duplicate' in finalResult && finalResult.duplicate) {
        setDuplicates(finalResult.duplicates ?? []);
        setReadySessionId(sessionId);
        setStep('Duplicate found. Review the warning before continuing.');
      }
      return false;
    }

    setIsError(false);
    setMessage(finalResult.message);
    setStep('Complete. The document is quarantined until malware scanning clears it.');
    sessionStorage.removeItem(SAVED_CAPTURE_KEY);
    setReadySessionId(null);
    return true;
  }

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setMessage('');
    setIsError(false);

    if (!selectedFile || !selectedMatter) {
      setIsError(true);
      setMessage('Take a document photo or choose a file and an accessible matter.');
      return;
    }
    if (selectedFile.size > MAX_DOCUMENT_SIZE_BYTES) {
      setIsError(true);
      setMessage('The file exceeds the 25 MB limit.');
      return;
    }
    if (!matterConfirmed) {
      setIsError(true);
      setMessage('Confirm that the paper folder and matter number match the scan.');
      return;
    }

    startTransition(async () => {
      if (readySessionId) {
        setStep('Finalizing the previously uploaded scan…');
        await finishExistingSession(readySessionId);
        return;
      }

      setStep('Checking for an identical file in this matter…');
      const clientSha256 = await sha256Hex(selectedFile);
      const duplicateResult = await checkDocumentCaptureDuplicate({
        matterId,
        sha256: clientSha256,
      });

      if (!duplicateResult.ok) {
        setIsError(true);
        setMessage(duplicateResult.message ?? 'The duplicate check failed.');
        return;
      }
      if (duplicateResult.duplicate && !duplicateAcknowledged) {
        setDuplicates(duplicateResult.duplicates);
        setIsError(true);
        setMessage('An identical file is already recorded in this matter. Review it before continuing.');
        setStep('Duplicate found. Nothing has been uploaded yet.');
        return;
      }

      const fingerprint = captureFingerprint({
        matterId,
        folderId,
        title,
        classification,
        file: selectedFile,
      });
      const sessionId = getOrCreateSessionId(fingerprint);

      setStep('Authorizing a retry-safe private upload…');
      const sessionResult = await createDocumentCaptureSession({
        sessionId,
        matterId,
        folderId: folderId || undefined,
        title,
        classification,
        fileName: selectedFile.name,
        mimeType: selectedFile.type || 'application/octet-stream',
        sizeBytes: selectedFile.size,
        matterConfirmed: true,
      });

      if (!sessionResult.ok || !sessionResult.session) {
        setIsError(true);
        setMessage(sessionResult.message ?? 'The secure scan session could not be started.');
        return;
      }

      if (sessionResult.alreadyFinalized) {
        setMessage(sessionResult.message ?? 'This scan was already recorded.');
        setStep('Complete. No duplicate was created.');
        sessionStorage.removeItem(SAVED_CAPTURE_KEY);
        return;
      }

      setStep('Uploading directly to private matter storage…');
      const supabase = createClient();
      const { error: uploadError } = await supabase.storage
        .from(DOCUMENT_BUCKET)
        .uploadToSignedUrl(
          sessionResult.session.storagePath,
          sessionResult.session.token,
          selectedFile,
          {
            contentType: sessionResult.session.mimeType,
            cacheControl: '0',
            upsert: true,
          },
        );

      if (uploadError) {
        setIsError(true);
        setMessage(`The private upload failed: ${uploadError.message}. Reselect the same file to retry safely.`);
        setStep('Upload interrupted. The same capture session can be retried.');
        return;
      }

      setReadySessionId(sessionId);
      setStep('Verifying bytes, checksum and matter metadata…');
      const completed = await finishExistingSession(sessionId);
      if (completed) {
        setDuplicates([]);
        setDuplicateAcknowledged(false);
      }
    });
  }

  if (matters.length === 0) {
    return (
      <div className="border border-dashed border-border bg-muted/20 p-6 text-sm leading-6 text-muted-foreground">
        No matter is available for assisted scanning. Assign the secretary or another contributor to the matter first.
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-6" aria-label="Secretary assisted scan station">
      <section className="border border-border bg-card p-5 md:p-6">
        <p className="text-sm font-semibold uppercase tracking-[0.18em] text-primary">1 · Match the paper file</p>
        <div className="mt-4 grid gap-4 md:grid-cols-2">
          <label className="space-y-2 text-sm font-medium">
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
            <span>Digital folder</span>
            <select
              value={folderId}
              onChange={(event) => setFolderId(event.target.value)}
              className="w-full rounded-md border border-input bg-background px-3 py-3"
            >
              <option value="">No digital subfolder</option>
              {availableFolders.map((folder) => (
                <option key={folder.id} value={folder.id}>{folder.name}</option>
              ))}
            </select>
          </label>
        </div>

        <div className="mt-5 border-2 border-black bg-white p-5 text-black">
          <p className="text-xs font-bold uppercase tracking-[0.2em]">Confirm against the physical folder</p>
          <p className="mt-3 text-2xl font-black">{selectedMatter?.matter_number}</p>
          <p className="mt-1 text-lg font-semibold">{selectedMatter?.title}</p>
          <label className="mt-5 flex items-start gap-3 text-sm font-semibold">
            <input
              type="checkbox"
              checked={matterConfirmed}
              onChange={(event) => setMatterConfirmed(event.target.checked)}
              className="mt-1 h-5 w-5"
            />
            <span>I checked the paper folder label and confirm this is the correct matter.</span>
          </label>
        </div>
      </section>

      <section className="border border-border bg-card p-5 md:p-6">
        <p className="text-sm font-semibold uppercase tracking-[0.18em] text-primary">2 · Preview and classify</p>
        <div className="mt-4 grid gap-5 lg:grid-cols-2">
          <div className="space-y-4">
            <div className="grid gap-3 sm:grid-cols-2">
              <label className="block space-y-2 rounded-md border border-input bg-background p-4 text-sm font-medium">
                <span>Take document photo</span>
                <input
                  ref={cameraInputRef}
                  type="file"
                  accept=".jpg,.jpeg,.png,image/jpeg,image/png"
                  capture="environment"
                  onChange={(event) => void handleFileSelection(event.target.files?.[0] ?? null, 'camera')}
                  className="block w-full text-sm"
                />
                <span className="block text-xs font-normal text-muted-foreground">
                  Opens the rear camera on supported phones. Review every page before upload.
                </span>
              </label>

              <label className="block space-y-2 rounded-md border border-input bg-background p-4 text-sm font-medium">
                <span>Scanned file</span>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".pdf,.docx,.jpg,.jpeg,.png,.txt,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document,image/jpeg,image/png,text/plain"
                  onChange={(event) => void handleFileSelection(event.target.files?.[0] ?? null, 'file')}
                  className="block w-full text-sm"
                />
                <span className="block text-xs font-normal text-muted-foreground">
                  Choose PDF, DOCX, JPG, PNG or TXT up to 25 MB.
                </span>
              </label>
            </div>

            <p className="text-xs leading-5 text-muted-foreground">
              Only the selected photo or file enters the existing duplicate check, signed private upload, checksum verification and quarantine workflow.
            </p>

            <label className="block space-y-2 text-sm font-medium">
              <span>Document title</span>
              <input
                value={title}
                onChange={(event) => {
                  setTitle(event.target.value);
                  setReadySessionId(null);
                }}
                maxLength={300}
                className="w-full rounded-md border border-input bg-background px-3 py-3"
                placeholder="Example: Complaint received 22 July 2026"
                required
              />
            </label>

            <label className="block space-y-2 text-sm font-medium">
              <span>Classification</span>
              <select
                value={classification}
                onChange={(event) => {
                  setClassification(event.target.value as DocumentCaptureClassification);
                  setReadySessionId(null);
                }}
                className="w-full rounded-md border border-input bg-background px-3 py-3"
              >
                {Object.entries(documentCaptureClassificationLabels).map(([value, label]) => (
                  <option key={value} value={value}>{label}</option>
                ))}
              </select>
            </label>
          </div>

          <div className="min-h-64 border border-dashed border-border bg-muted/20 p-4">
            <p className="text-sm font-semibold">Preview</p>
            {!selectedFile ? (
              <p className="mt-4 text-sm text-muted-foreground">Take a document photo or choose a scanned file to preview it here.</p>
            ) : previewUrl && selectedFile.type.startsWith('image/') ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={previewUrl} alt="Selected scanned document preview" className="mt-3 max-h-96 w-full object-contain" />
            ) : previewUrl && selectedFile.type === 'application/pdf' ? (
              <iframe title="Selected PDF preview" src={previewUrl} className="mt-3 h-96 w-full border border-border bg-white" />
            ) : textPreview !== null ? (
              <pre className="mt-3 max-h-96 overflow-auto whitespace-pre-wrap bg-white p-4 text-xs text-black">{textPreview}</pre>
            ) : (
              <div className="mt-4 text-sm leading-6">
                <p className="font-semibold">{selectedFile.name}</p>
                <p className="text-muted-foreground">{selectedFile.type || 'Unknown file type'} · {Math.ceil(selectedFile.size / 1024)} KB</p>
                <p className="mt-3 text-muted-foreground">A visual browser preview is not available for this file type. Confirm the file name and paper source carefully.</p>
              </div>
            )}
          </div>
        </div>
      </section>

      {duplicates.length > 0 ? (
        <section className="border-2 border-amber-500 bg-amber-50 p-5 text-amber-950" aria-labelledby="duplicate-warning-heading">
          <h2 id="duplicate-warning-heading" className="text-lg font-bold">Possible duplicate — stop and check</h2>
          <p className="mt-2 text-sm leading-6">The exact same SHA-256 file is already recorded in this matter:</p>
          <ul className="mt-3 space-y-2 text-sm">
            {duplicates.map((duplicate) => (
              <li key={duplicate.versionId} className="border-l-2 border-amber-700 pl-3">
                <strong>{duplicate.title}</strong> · {duplicate.fileName} · {new Date(duplicate.createdAt).toLocaleString()}
              </li>
            ))}
          </ul>
          <label className="mt-4 flex items-start gap-3 text-sm font-semibold">
            <input
              type="checkbox"
              checked={duplicateAcknowledged}
              onChange={(event) => setDuplicateAcknowledged(event.target.checked)}
              className="mt-1 h-5 w-5"
            />
            <span>I reviewed the existing file and intentionally need another recorded copy.</span>
          </label>
        </section>
      ) : null}

      <section className="border border-border bg-card p-5 md:p-6">
        <p className="text-sm font-semibold uppercase tracking-[0.18em] text-primary">3 · Secure and quarantine</p>
        <div className="mt-4 border-l-4 border-primary bg-muted/30 p-4 text-sm leading-6">
          <p className="font-semibold">Current step: {step}</p>
          <p className="mt-1 text-muted-foreground">Refresh or retry with the same file and details: the same capture session and version identity will be reused.</p>
        </div>

        {message ? (
          <div
            role="status"
            className={`mt-4 border px-4 py-3 text-sm ${isError ? 'border-destructive/40 bg-destructive/10 text-destructive' : 'border-emerald-400 bg-emerald-50 text-emerald-900'}`}
          >
            {message}
          </div>
        ) : null}

        <div className="mt-5 flex flex-wrap gap-3">
          <button
            type="submit"
            disabled={isPending || !selectedFile || !matterConfirmed || (duplicates.length > 0 && !duplicateAcknowledged)}
            className="min-h-12 rounded-md bg-primary px-6 py-3 font-semibold text-primary-foreground hover:bg-primary/90 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {isPending ? 'Securing scan…' : readySessionId ? 'Finalize checked duplicate' : 'Upload and quarantine scan'}
          </button>
          <button
            type="button"
            onClick={resetCapture}
            disabled={isPending}
            className="min-h-12 rounded-md border border-border bg-background px-5 py-3 font-semibold hover:border-primary/60 disabled:opacity-50"
          >
            Start a new capture
          </button>
        </div>
      </section>
    </form>
  );
}
