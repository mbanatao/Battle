import { z } from 'zod';

export const DOCUMENT_BUCKET = process.env.NEXT_PUBLIC_BATALLA_SHARED_DATABASE === 'true'
  ? 'batalla-matter-documents'
  : 'matter-documents';
export const MAX_DOCUMENT_SIZE_BYTES = 25 * 1024 * 1024;

export const ALLOWED_DOCUMENT_TYPES = {
  'application/pdf': ['pdf'],
  'image/jpeg': ['jpg', 'jpeg'],
  'image/png': ['png'],
  'text/plain': ['txt'],
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document': ['docx'],
} as const;

export const DocumentUploadSessionSchema = z.object({
  matterId: z.string().uuid(),
  existingDocumentId: z.string().uuid().optional(),
  folderId: z.string().uuid().optional(),
  title: z.string().trim().min(1).max(300),
  fileName: z.string().trim().min(1).max(255),
  mimeType: z.string().trim().min(1).max(160),
  sizeBytes: z.number().int().positive().max(MAX_DOCUMENT_SIZE_BYTES),
});

export const FinalizeDocumentUploadSchema = DocumentUploadSessionSchema.extend({
  documentId: z.string().uuid(),
  versionId: z.string().uuid(),
  storagePath: z.string().min(1).max(1024),
});

export const DocumentDownloadSchema = z.object({
  matterId: z.string().uuid(),
  versionId: z.string().uuid(),
});

function extensionOf(fileName: string): string {
  const lastDot = fileName.lastIndexOf('.');
  return lastDot > -1 ? fileName.slice(lastDot + 1).toLowerCase() : '';
}

export function validateDocumentType(fileName: string, mimeType: string): string | null {
  const allowedExtensions = ALLOWED_DOCUMENT_TYPES[mimeType as keyof typeof ALLOWED_DOCUMENT_TYPES];
  if (!allowedExtensions) {
    return 'Unsupported file type. Allowed types are PDF, DOCX, JPG, PNG, and TXT.';
  }

  const extension = extensionOf(fileName);
  if (!(allowedExtensions as readonly string[]).includes(extension)) {
    return `The .${extension || 'unknown'} extension does not match the declared file type.`;
  }

  return null;
}

export function sanitizeDocumentFileName(fileName: string): string {
  const baseName = fileName
    .normalize('NFKC')
    .split(/[\\/]/)
    .pop()
    ?.trim() || 'document';

  const sanitized = baseName
    .replace(/[\u0000-\u001f\u007f]/g, '')
    .replace(/[^a-zA-Z0-9._ -]/g, '_')
    .replace(/\s+/g, ' ')
    .replace(/^\.+/, '')
    .slice(0, 180)
    .trim();

  return sanitized || 'document';
}

export function buildDocumentStoragePath(input: {
  firmId: string;
  matterId: string;
  documentId: string;
  versionId: string;
  fileName: string;
}): string {
  return [
    input.firmId,
    input.matterId,
    input.documentId,
    input.versionId,
    sanitizeDocumentFileName(input.fileName),
  ].join('/');
}
