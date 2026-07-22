'use server';

import { createHash } from 'node:crypto';
import { revalidatePath } from 'next/cache';
import { requireFirmContext } from '@/lib/auth/current-firm';
import { createClient } from '@/lib/supabase/server';
import {
  CheckDocumentCaptureDuplicateSchema,
  FinalizeDocumentCaptureSchema,
  StartDocumentCaptureSchema,
} from '@/lib/validation/document-capture';
import {
  DOCUMENT_BUCKET,
  sanitizeDocumentFileName,
  validateDocumentType,
} from '@/lib/validation/document-upload';

function fileSignatureMatches(bytes: Uint8Array, mimeType: string): boolean {
  if (mimeType === 'application/pdf') {
    return new TextDecoder().decode(bytes.slice(0, 5)) === '%PDF-';
  }
  if (mimeType === 'image/jpeg') {
    return bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff;
  }
  if (mimeType === 'image/png') {
    return [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]
      .every((value, index) => bytes[index] === value);
  }
  if (mimeType === 'application/vnd.openxmlformats-officedocument.wordprocessingml.document') {
    return bytes[0] === 0x50 && bytes[1] === 0x4b && bytes[2] === 0x03 && bytes[3] === 0x04;
  }
  if (mimeType === 'text/plain') {
    return !bytes.slice(0, 4096).includes(0);
  }
  return false;
}

type DuplicateDocument = {
  versionId: string;
  documentId: string;
  fileName: string;
  title: string;
  createdAt: string;
};

type RawDuplicateVersion = {
  id: string;
  document_id: string;
  file_name: string;
  created_at: string;
  document: { title: string } | { title: string }[] | null;
};

type CaptureSessionRow = {
  id: string;
  matter_id: string;
  document_id: string;
  version_id: string;
  file_name: string;
  mime_type: string;
  size_bytes: number;
  storage_path: string;
  status: 'authorized' | 'finalized' | 'cancelled';
};

function firstRelated<T>(value: T | T[] | null): T | null {
  return Array.isArray(value) ? value[0] ?? null : value;
}

async function findDuplicates(
  matterId: string,
  sha256: string,
  excludedVersionId?: string,
): Promise<DuplicateDocument[]> {
  const context = await requireFirmContext();
  const supabase = await createClient();

  let query = supabase
    .from('document_versions')
    .select(`
      id,
      document_id,
      file_name,
      created_at,
      document:documents!inner(title, matter_id)
    `)
    .eq('firm_id', context.firm.id)
    .eq('sha256', sha256)
    .eq('document.matter_id', matterId)
    .order('created_at', { ascending: false })
    .limit(5);

  if (excludedVersionId) query = query.neq('id', excludedVersionId);

  const { data, error } = await query;
  if (error) throw error;

  return ((data ?? []) as unknown as RawDuplicateVersion[]).map((version) => ({
    versionId: version.id,
    documentId: version.document_id,
    fileName: version.file_name,
    title: firstRelated(version.document)?.title ?? 'Existing document',
    createdAt: version.created_at,
  }));
}

export async function checkDocumentCaptureDuplicate(rawData: {
  matterId: string;
  sha256: string;
}) {
  try {
    const data = CheckDocumentCaptureDuplicateSchema.parse(rawData);
    const duplicates = await findDuplicates(data.matterId, data.sha256);

    return {
      ok: true as const,
      duplicate: duplicates.length > 0,
      duplicates,
    };
  } catch (error: unknown) {
    return {
      ok: false as const,
      duplicate: false,
      duplicates: [] as DuplicateDocument[],
      message: error instanceof Error && error.message
        ? error.message
        : 'The duplicate check could not be completed.',
    };
  }
}

export async function createDocumentCaptureSession(rawData: {
  sessionId: string;
  matterId: string;
  folderId?: string;
  title: string;
  classification: 'internal' | 'confidential' | 'privileged';
  fileName: string;
  mimeType: string;
  sizeBytes: number;
  matterConfirmed: true;
}) {
  try {
    const data = StartDocumentCaptureSchema.parse(rawData);
    const fileName = sanitizeDocumentFileName(data.fileName);
    const typeError = validateDocumentType(fileName, data.mimeType);
    if (typeError) return { ok: false as const, message: typeError };

    await requireFirmContext();
    const supabase = await createClient();
    const { data: rows, error } = await supabase.rpc('start_document_capture_session', {
      p_session_id: data.sessionId,
      p_matter_id: data.matterId,
      p_folder_id: data.folderId ?? null,
      p_title: data.title,
      p_classification: data.classification,
      p_file_name: fileName,
      p_mime_type: data.mimeType,
      p_size_bytes: data.sizeBytes,
      p_matter_confirmed: true,
    });

    const session = rows?.[0];
    if (error || !session) {
      return {
        ok: false as const,
        message: error?.message ?? 'The secure capture session could not be started.',
      };
    }

    if (session.capture_status === 'finalized') {
      return {
        ok: true as const,
        alreadyFinalized: true as const,
        session: {
          sessionId: session.session_id as string,
          matterId: data.matterId,
          documentId: session.document_id as string,
          versionId: session.version_id as string,
          storagePath: session.storage_path as string,
          fileName,
          mimeType: data.mimeType,
          sizeBytes: data.sizeBytes,
        },
        message: 'This scan session was already finalized. No duplicate was created.',
      };
    }

    const { data: signedUpload, error: signedError } = await supabase.storage
      .from(DOCUMENT_BUCKET)
      .createSignedUploadUrl(session.storage_path as string, { upsert: true });

    if (signedError || !signedUpload?.token) {
      return {
        ok: false as const,
        message: 'The private upload authorization could not be created.',
      };
    }

    return {
      ok: true as const,
      alreadyFinalized: false as const,
      session: {
        sessionId: session.session_id as string,
        matterId: data.matterId,
        documentId: session.document_id as string,
        versionId: session.version_id as string,
        storagePath: session.storage_path as string,
        fileName,
        mimeType: data.mimeType,
        sizeBytes: data.sizeBytes,
        token: signedUpload.token,
        expiresAt: session.expires_at as string,
      },
    };
  } catch (error: unknown) {
    return {
      ok: false as const,
      message: error instanceof Error && error.message
        ? error.message
        : 'The secure capture session could not be started.',
    };
  }
}

export async function finalizeDocumentCapture(rawData: {
  sessionId: string;
  duplicateAcknowledged?: boolean;
}) {
  try {
    const data = FinalizeDocumentCaptureSchema.parse(rawData);
    const context = await requireFirmContext();
    const supabase = await createClient();

    const { data: sessionData, error: sessionError } = await supabase
      .from('document_capture_sessions')
      .select('id, matter_id, document_id, version_id, file_name, mime_type, size_bytes, storage_path, status')
      .eq('id', data.sessionId)
      .eq('firm_id', context.firm.id)
      .eq('actor_user_id', context.userId)
      .maybeSingle();

    if (sessionError || !sessionData) {
      return { ok: false as const, message: 'The document capture session is not accessible.' };
    }

    const session = sessionData as CaptureSessionRow;
    if (session.status === 'finalized') {
      const { data: version } = await supabase
        .from('document_versions')
        .select('version_number, sha256')
        .eq('id', session.version_id)
        .eq('firm_id', context.firm.id)
        .maybeSingle();

      return {
        ok: true as const,
        alreadyFinalized: true as const,
        documentId: session.document_id,
        versionId: session.version_id,
        versionNumber: version?.version_number ?? 1,
        sha256: version?.sha256 ?? null,
        message: 'This scan was already recorded. No duplicate was created.',
      };
    }

    const { data: blob, error: downloadError } = await supabase.storage
      .from(DOCUMENT_BUCKET)
      .download(session.storage_path);

    if (downloadError || !blob) {
      return { ok: false as const, message: 'The uploaded scan could not be verified.' };
    }

    const bytes = new Uint8Array(await blob.arrayBuffer());
    if (bytes.byteLength !== session.size_bytes) {
      return { ok: false as const, message: 'The uploaded scan size does not match the selected file.' };
    }
    if (!fileSignatureMatches(bytes, session.mime_type)) {
      return { ok: false as const, message: 'The uploaded bytes do not match the declared file type.' };
    }

    const sha256 = createHash('sha256').update(bytes).digest('hex');
    const duplicates = await findDuplicates(session.matter_id, sha256, session.version_id);
    if (duplicates.length > 0 && !data.duplicateAcknowledged) {
      return {
        ok: false as const,
        duplicate: true as const,
        duplicates,
        sha256,
        message: 'An identical file already exists in this matter. Confirm before creating another copy.',
      };
    }

    const { data: result, error: finalizeError } = await supabase.rpc(
      'finalize_document_capture_session',
      {
        p_session_id: session.id,
        p_sha256: sha256,
      },
    );

    if (finalizeError || !result?.[0]) {
      return {
        ok: false as const,
        message: finalizeError?.message ?? 'The scanned document could not be finalized.',
      };
    }

    revalidatePath('/dashboard');
    revalidatePath('/dashboard/scan');
    revalidatePath(`/dashboard/matters/${session.matter_id}/vault`);

    return {
      ok: true as const,
      alreadyFinalized: false as const,
      duplicate: duplicates.length > 0,
      documentId: result[0].document_id as string,
      versionId: result[0].version_id as string,
      versionNumber: result[0].version_number as number,
      classification: result[0].classification as string,
      sha256,
      message: 'Scan recorded and quarantined. It remains unavailable until malware scanning reports it clean.',
    };
  } catch (error: unknown) {
    return {
      ok: false as const,
      message: error instanceof Error && error.message
        ? error.message
        : 'The scanned document could not be finalized.',
    };
  }
}
