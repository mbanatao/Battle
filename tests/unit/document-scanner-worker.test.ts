import { describe, expect, it } from 'vitest';
import {
  hashClamdResponse,
  parseScanReply,
  parseVersionCommands,
} from '../../services/document-scanner/src/clamd';

describe('private ClamD scanner worker', () => {
  it('requires INSTREAM and extracts engine and definition identity', () => {
    const info = parseVersionCommands(
      'ClamAV 1.4.5/27680/Wed Jul 22 06:10:00 2026\nCOMMANDS: PING VERSION VERSIONCOMMANDS INSTREAM',
    );

    expect(info).toMatchObject({
      engineName: 'ClamAV',
      engineVersion: '1.4.5',
      definitionVersion: '27680',
      definitionDate: 'Wed Jul 22 06:10:00 2026',
    });
  });

  it('fails closed when the daemon does not advertise streamed scanning', () => {
    expect(() => parseVersionCommands(
      'ClamAV 1.4.5/27680/Wed Jul 22 06:10:00 2026\nCOMMANDS: PING VERSION',
    )).toThrow('does not advertise INSTREAM');
  });

  it('parses clean, infected and error responses without ambiguity', () => {
    expect(parseScanReply('stream: OK\0')).toEqual({
      status: 'clean',
      response: 'stream: OK',
    });
    expect(parseScanReply('stream: Eicar-Signature FOUND\0')).toEqual({
      status: 'infected',
      response: 'stream: Eicar-Signature FOUND',
      detectionName: 'Eicar-Signature',
    });
    expect(parseScanReply('stream: INSTREAM size limit exceeded ERROR\0')).toEqual({
      status: 'error',
      response: 'stream: INSTREAM size limit exceeded ERROR',
      diagnostic: 'INSTREAM size limit exceeded',
    });
  });

  it('hashes the normalized scanner response for evidence without storing it', () => {
    expect(hashClamdResponse('stream: OK')).toMatch(/^[0-9a-f]{64}$/);
    expect(hashClamdResponse('stream: OK')).toBe(hashClamdResponse('stream: OK'));
    expect(hashClamdResponse('stream: OK')).not.toBe(
      hashClamdResponse('stream: Eicar-Signature FOUND'),
    );
  });
});
