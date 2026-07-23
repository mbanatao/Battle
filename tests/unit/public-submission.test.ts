// @vitest-environment node

import { describe, expect, it } from 'vitest';
import { createPublicSubmissionSecurityContext } from '@/lib/security/public-submission';

const secret = 'synthetic-rate-limit-secret-used-only-for-tests';
const fallbackSecret = 'synthetic-supabase-server-secret-used-only-for-tests';

describe('public submission security context', () => {
  it('creates a stable HMAC key without returning the source address', () => {
    const first = createPublicSubmissionSecurityContext(
      new Request('https://example.test/api/public/inquiries', {
        headers: { 'x-vercel-forwarded-for': '203.0.113.10' },
      }),
      secret,
    );
    const second = createPublicSubmissionSecurityContext(
      new Request('https://example.test/api/public/inquiries', {
        headers: { 'x-vercel-forwarded-for': '203.0.113.10' },
      }),
      secret,
    );

    expect(first.rateLimitKey).toBe(second.rateLimitKey);
    expect(first.rateLimitKey).toMatch(/^[0-9a-f]{64}$/);
    expect(first.rateLimitKey).not.toContain('203.0.113.10');
    expect(first.requestId).not.toBe(second.requestId);
  });

  it('uses the Vercel-forwarded address before fallback proxy headers', () => {
    const preferred = createPublicSubmissionSecurityContext(
      new Request('https://example.test/api/public/inquiries', {
        headers: {
          'x-forwarded-for': '198.51.100.40',
          'x-vercel-forwarded-for': '203.0.113.10',
        },
      }),
      secret,
    );
    const vercelOnly = createPublicSubmissionSecurityContext(
      new Request('https://example.test/api/public/inquiries', {
        headers: { 'x-vercel-forwarded-for': '203.0.113.10' },
      }),
      secret,
    );

    expect(preferred.rateLimitKey).toBe(vercelOnly.rateLimitKey);
  });

  it('derives a stable domain-separated fallback from the Supabase server secret', () => {
    const first = createPublicSubmissionSecurityContext(
      new Request('https://example.test/api/public/inquiries', {
        headers: { 'x-vercel-forwarded-for': '203.0.113.10' },
      }),
      undefined,
      fallbackSecret,
    );
    const second = createPublicSubmissionSecurityContext(
      new Request('https://example.test/api/public/inquiries', {
        headers: { 'x-vercel-forwarded-for': '203.0.113.10' },
      }),
      undefined,
      fallbackSecret,
    );

    expect(first.rateLimitKey).toBe(second.rateLimitKey);
    expect(first.rateLimitKey).toMatch(/^[0-9a-f]{64}$/);
    expect(first.rateLimitKey).not.toContain(fallbackSecret);
  });

  it('rejects an explicitly weak server secret instead of silently replacing it', () => {
    const request = new Request('https://example.test/api/public/inquiries');

    expect(() => createPublicSubmissionSecurityContext(request, 'too-short', fallbackSecret)).toThrow(
      'PUBLIC_FORM_RATE_LIMIT_SECRET must contain at least 32 characters.',
    );
  });

  it('fails closed when neither a dedicated nor a Supabase server secret is available', () => {
    const request = new Request('https://example.test/api/public/inquiries');

    expect(() => createPublicSubmissionSecurityContext(request, undefined, undefined)).toThrow(
      'PUBLIC_FORM_RATE_LIMIT_SECRET must contain at least 32 characters.',
    );
  });
});
