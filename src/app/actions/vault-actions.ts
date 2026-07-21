'use server';

import { createHash, randomUUID } from 'node:crypto';
import { revalidatePath } from 'next/cache';
import { z } from 'zod';
import { requireFirmContext } from '@/lib/auth/current-firm';
import { createClient } from '@/lib/supabase/server';
import {
  buildDocumentStoragePath,
  DOCUMENT_BUCKET,
  DocumentDownloadSchema,
  DocumentUploadSessionSchema,
  FinalizeDocumentUploadSchema,
  sanitizeDocumentFileName,
  validateDocumentType,
} from '@/lib/validation/document-upload';

const CreateFolderSchema = z.object({
  matterId: z.string().uuid(),
  name: z.string().trim().min(1).max(255),
  parentId: z.string().uuid().optional(),
});

async function canContributeToMatter(matterId: string): Promise<boolean> {
  const supabase = await createClient();
  const { data, error } = await supabase.rpc('can_contribute_matter', {
    p_matter_id: matterId,
  });
  return !error && data === true;
}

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

export async function createFolder(data: z.infer<typeof CreateFolderSchema>) {
  try {
    const { matterId, name, parentId } = CreateFolderSchema.parse(data);
    const context = await requireFirmContext();
    const supabase = await createClient();

    if (!(await canContributeToMatter(matterId))) {
      return { ok: false, message: 'You do not have permission to change this matter vault.' };
    }

    const { error } = await supabase
      .from('document_folders')
      .insert({
        firm_id: context.firm.id,
        matter_id: matterId,
        name,
        parent_id: parentId,
      });

    if (error) throw error;

    revalidatePath(`/dashboard/matters/${matterId}/vault`);
    return { ok: true };
  } catch (error: unknown) {
    return {
      ok: false,
      message: error instanceof Error && error.message
        ? error.message
        : 'Failed to create folder',
    };
  }
}

export async function createDocumentUploadSession(
  rawData: z.infer<typeof DocumentUploadSessionSchema>,
) {
  try {
    const data = DocumentUploadSessionSchema.parse(rawData);
    const typeError = validateDocumentType(data.fileName, data.mimeType);
    if (typeError) return { ok: false, message: typeError };

    const context = await requireFirmContext();
    const supabase = await createClient();

    if (!(await canContributeToMatter(data.matterId))) {
      return { ok: false, message: 'You do not have permission to upload to this matter.' };
    }

    if (data.folderId) {
      const { data: folder } = await supabase
        .from('document_folders')
        .select('id')
        .eq('id', data.folderId)
        .eq('firm_id', context.firm.id)
        .eq('matter_id', data.matterId)
        .maybeSingle();
      if (!folder) return { ok: false, message: 'The selected folder is not part of this matter.' };
    }

    const documentId = data.existingDocumentId ?? randomUUID();
    if (data.existingDocumentId) {
      const { data: document } = await supabase
        .from('documents')
        .select('id')
        .eq('id', data.existingDocumentId)
        .eq('firm_id', context.firm.id)
        .eq('matter_id', data.matterId)
        .maybeSingle();
      if (!document) return { ok: false, message: 'The document is not accessible in this matter.' };
    }

    const versionId = randomUUID();
    const fileName = sanitizeDocumentFileName(data.fileName);
    const storagePath = buildDocumentStoragePath({
      firmId: context.firm.id,
      matterId: data.matterId,
      documentId,
      versionId,
      fileName,
    });

    const { data: signedUpload, error } = await supabase.storage
      .from(DOCUMENT_BUCKET)
      .createSignedUploadUrl(storagePath, { upsert: false });

    if (error || !signedUpload?.token) {
      return { ok: false, message: 'Unable to create a secure upload session.' };
    }

    return {
      ok: true,
      session: {
        matterId: data.matterId,
        documentId,
        versionId,
        folderId: data.folderId,
        title: data.title,
        fileName,
        mimeType: data.mimeType,
        sizeBytes: data.sizeBytes,
        storagePath,
        token: signedUpload.token,
      },
    };
  } catch (error: unknown) {
    return {
      ok: false,
      message: error instanceof Error && error.message
        ? error.message
        : 'Unable to create the upload session.',
    };
  }
}

export async function finalizeDocumentUpload(
  rawData: z.infer<typeof FinalizeDocumentUploadSchema>,
) {
  try {
    const data = FinalizeDocumentUploadSchema.parse(rawData);
    const typeError = validateDocumentType(data.fileName, data.mimeType);
    if (typeError) return { ok: false, message: typeError };

    const context = await requireFirmContext();
    const supabase = await createClient();

    if (!(await canContributeToMatter(data.matterId))) {
      return { ok: false, message: 'You do not have permission to finalize this upload.' };
    }

    const expectedPath = buildDocumentStoragePath({
      firmId: context.firm.id,
      matterId: data.matterId,
      documentId: data.documentId,
      versionId: data.versionId,
      fileName: data.fileName,
    });
    if (data.storagePath !== expectedPath) {
      return { ok: false, message: 'The upload path does not match this document session.' };
    }

    const { data: blob, error: downloadError } = await supabase.storage
      .from(DOCUMENT_BUCKET)
      .download(data.storagePath);
    if (downloadError || !blob) {
      return { ok: false, message: 'The uploaded object could not be verified.' };
    }

    const bytes = new Uint8Array(await blob.arrayBuffer());
    if (bytes.byteLength !== data.sizeBytes) {
      return { ok: false, message: 'The uploaded file size does not match the declared size.' };
    }
    if (!fileSignatureMatches(bytes, data.mimeType)) {
      return { ok: false, message: 'The uploaded bytes do not match the declared file type.' };
    }

    const sha256 = createHash('sha256').update(bytes).digest('hex');
    const { data: result, error: finalizeError } = await supabase.rpc('finalize_document_upload', {
      p_matter_id: data.matterId,
      p_document_id: data.documentId,
      p_version_id: data.versionId,
      p_title: data.title,
      p_file_name: data.fileName,
      p_mime_type: data.mimeType,
      p_size_bytes: data.sizeBytes,
      p_storage_path: data.storagePath,
      p_sha256: sha256,
      p_folder_id: data.folderId ?? null,
    });

    if (finalizeError || !result?.[0]) {
      return { ok: false, message: finalizeError?.message ?? 'Unable to finalize document metadata.' };
    }

    revalidatePath(`/dashboard/matters/${data.matterId}/vault`);
    return {
      ok: true,
      documentId: result[0].document_id as string,
      versionId: result[0].version_id as string,
      versionNumber: result[0].version_number as number,
      sha256,
      message: 'Upload recorded. Download remains blocked until malware scanning is cleared.',
    };
  } catch (error: unknown) {
    return {
      ok: false,
      message: error instanceof Error && error.message
        ? error.message
        : 'Unable to finalize the upload.',
    };
  }
}

export async function getDocumentDownloadUrl(
  rawData: z.infer<typeof DocumentDownloadSchema>,
) {
  try {
    const data = DocumentDownloadSchema.parse(rawData);
    const context = await requireFirmContext();
    const supabase = await createClient();

    const { data: version } = await supabase
      .from('document_versions')
      .select('id, document_id, storage_path, file_name, malware_status, checksum_verification, documents!inner(matter_id)')
      .eq('id', data.versionId)
      .eq('firm_id', context.firm.id)
      .eq('documents.matter_id', data.matterId)
      .maybeSingle();

    if (!version) return { ok: false, message: 'Document version not found.' };
    if (version.malware_status !== 'clean') {
      return { ok: false, message: 'Download is blocked until malware scanning reports this version clean.' };
    }
    if (version.checksum_verification !== 'verified') {
      return { ok: false, message: 'Download is blocked because file integrity is not verified.' };
    }

    const { data: signed, error } = await supabase.storage
      .from(DOCUMENT_BUCKET)
      .createSignedUrl(version.storage_path, 60, { download: version.file_name });
    if (error || !signed?.signedUrl) {
      return { ok: false, message: 'Unable to create a secure download link.' };
    }

    const { error: eventError } = await supabase
      .from('document_access_events')
      .insert({
        firm_id: context.firm.id,
        document_id: version.document_id,
        version_id: version.id,
        action: 'download',
        actor_id: context.userId,
      });
    if (eventError) {
      return { ok: false, message: 'The download could not be audited, so access was denied.' };
    }

    return { ok: true, url: signed.signedUrl };
  } catch (error: unknown) {
    return {
      ok: false,
      message: error instanceof Error && error.message
        ? error.message
        : 'Unable to download the document.',
    };
  }
}
