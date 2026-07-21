import { describe, expect, it } from 'vitest';
import {
  buildDocumentStoragePath,
  MAX_DOCUMENT_SIZE_BYTES,
  sanitizeDocumentFileName,
  validateDocumentType,
} from '@/lib/validation/document-upload';

describe('document upload validation', () => {
  it('accepts an allowed MIME and matching extension', () => {
    expect(validateDocumentType('engagement.pdf', 'application/pdf')).toBeNull();
    expect(validateDocumentType(
      'draft.docx',
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    )).toBeNull();
  });

  it('rejects unsupported and mismatched file types', () => {
    expect(validateDocumentType('script.exe', 'application/octet-stream')).toMatch(/unsupported/i);
    expect(validateDocumentType('renamed.jpg', 'application/pdf')).toMatch(/does not match/i);
  });

  it('sanitizes path traversal and unsafe filename characters', () => {
    expect(sanitizeDocumentFileName('../../Client: Letter?.pdf')).toBe('Client_ Letter_.pdf');
    expect(sanitizeDocumentFileName('\\server\\share\\file.pdf')).toBe('file.pdf');
  });

  it('builds the storage path expected by the existing RLS helpers', () => {
    expect(buildDocumentStoragePath({
      firmId: '00000000-0000-0000-0000-000000000001',
      matterId: '00000000-0000-0000-0000-000000000002',
      documentId: '00000000-0000-0000-0000-000000000003',
      versionId: '00000000-0000-0000-0000-000000000004',
      fileName: '../Evidence.pdf',
    })).toBe(
      '00000000-0000-0000-0000-000000000001/'
      + '00000000-0000-0000-0000-000000000002/'
      + '00000000-0000-0000-0000-000000000003/'
      + '00000000-0000-0000-0000-000000000004/'
      + 'Evidence.pdf',
    );
  });

  it('keeps the configured size limit at 25 MB', () => {
    expect(MAX_DOCUMENT_SIZE_BYTES).toBe(25 * 1024 * 1024);
  });
});
