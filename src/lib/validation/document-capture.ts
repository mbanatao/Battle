import { z } from 'zod';
import { MAX_DOCUMENT_SIZE_BYTES } from '@/lib/validation/document-upload';

export const DocumentCaptureClassificationSchema = z.enum([
  'internal',
  'confidential',
  'privileged',
]);

export const StartDocumentCaptureSchema = z.object({
  sessionId: z.string().uuid(),
  matterId: z.string().uuid(),
  folderId: z.string().uuid().optional(),
  title: z.string().trim().min(1).max(300),
  classification: DocumentCaptureClassificationSchema,
  fileName: z.string().trim().min(1).max(255),
  mimeType: z.string().trim().min(1).max(160),
  sizeBytes: z.number().int().positive().max(MAX_DOCUMENT_SIZE_BYTES),
  matterConfirmed: z.literal(true),
});

export const CheckDocumentCaptureDuplicateSchema = z.object({
  matterId: z.string().uuid(),
  sha256: z.string().regex(/^[0-9a-f]{64}$/),
});

export const FinalizeDocumentCaptureSchema = z.object({
  sessionId: z.string().uuid(),
  duplicateAcknowledged: z.boolean().default(false),
});

export type DocumentCaptureClassification = z.infer<
  typeof DocumentCaptureClassificationSchema
>;

export const documentCaptureClassificationLabels: Record<
  DocumentCaptureClassification,
  string
> = {
  internal: 'Internal office material',
  confidential: 'Confidential matter document',
  privileged: 'Privileged legal material',
};
