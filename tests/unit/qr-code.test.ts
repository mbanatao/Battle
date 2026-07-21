import { describe, expect, it } from 'vitest';
import { buildAuthenticatedFolderUrl, resolveApplicationOrigin } from '@/lib/qr/authenticated-folder-link';
import { encodeQrCode, qrCodeSvgPath } from '@/lib/qr/qr-code';

const folderId = '20000000-0000-0000-0000-000000000009';
const canonicalTarget = `https://battletested.vercel.app/dashboard/folders/${folderId}`;

describe('local authenticated folder QR', () => {
  it('encodes the canonical authenticated folder URL into a version 5 matrix', () => {
    const matrix = encodeQrCode(canonicalTarget);

    expect(matrix.version).toBe(5);
    expect(matrix.size).toBe(37);
    expect(matrix.modules).toHaveLength(37);
    expect(matrix.modules.every((row) => row.length === 37)).toBe(true);
  });

  it('preserves the required finder and dark function modules', () => {
    const matrix = encodeQrCode(canonicalTarget);

    expect(matrix.modules[0][0]).toBe(true);
    expect(matrix.modules[0][matrix.size - 1]).toBe(true);
    expect(matrix.modules[matrix.size - 1][0]).toBe(true);
    expect(matrix.modules[matrix.size - 8][8]).toBe(true);
  });

  it('creates a deterministic local SVG path without network input', () => {
    const first = encodeQrCode(canonicalTarget);
    const second = encodeQrCode(canonicalTarget);
    const path = qrCodeSvgPath(first);

    expect(first.modules).toEqual(second.modules);
    expect(path).toBe(qrCodeSvgPath(second));
    expect(path.startsWith('M')).toBe(true);
    expect(path).not.toContain('http');
  });

  it('fails closed when an unexpected target exceeds the focused encoder capacity', () => {
    expect(() => encodeQrCode(`https://example.com/${'x'.repeat(120)}`)).toThrow(
      'authenticated QR target is too long',
    );
  });
});

describe('authenticated folder URL origin', () => {
  it('uses an explicitly configured trusted origin first', () => {
    expect(
      resolveApplicationOrigin({
        configuredOrigin: 'https://battletested.vercel.app/',
        requestHost: 'malicious.example',
        requestProtocol: 'https',
      }),
    ).toBe('https://battletested.vercel.app');
  });

  it('accepts the current Vercel request host but rejects an arbitrary request host', () => {
    expect(
      resolveApplicationOrigin({
        requestHost: 'battle-preview-123.vercel.app',
        requestProtocol: 'https',
      }),
    ).toBe('https://battle-preview-123.vercel.app');

    expect(
      resolveApplicationOrigin({
        requestHost: 'malicious.example',
        requestProtocol: 'https',
        vercelProductionHost: 'battle-git-main.vercel.app',
      }),
    ).toBe('https://battle-git-main.vercel.app');
  });

  it('builds only the authenticated office folder route', () => {
    expect(buildAuthenticatedFolderUrl('https://battletested.vercel.app', folderId)).toBe(
      canonicalTarget,
    );
  });
});
