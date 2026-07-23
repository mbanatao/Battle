// @vitest-environment node

import { describe, expect, it } from 'vitest';
import { createPublicSubmissionSecurityContext } from '@/lib/security/public-submission';

const secret = 'synthetic-rate-limit-secret-used-only-for-tests';
const fallbackSecret = 'synthetic-service-role-fallback-used-only-for-tests';

describe('public submission security context', () => {
  it('creates a stable HMAC key without returning the source address', () => {
    const first = createPublicSubmissionSecurityContext(
      new Request('https://example.test/api/public/inquiries', {
        headers: { 'x-vercel-forwarded-for': '203.0.113.10' },
      }),
      secret,
      null,
    );
    const second = createPublicSubmissionSecurityContext(
      new Request('https://example.test/api/public/inquiries', {
        headers: { 'x-vercel-forwarded-for': '203.0.113.10' },
      }),
      secret,
      null,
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
      null,
    );
    const vercelOnly = createPublicSubmissionSecurityContext(
      new Request('https://example.test/api/public/inquiries', {
        headers: { 'x-vercel-forwarded-for': '203.0.113.10' },
      }),
      secret,
      null,
    );

    expect(preferred.rateLimitKey).toBe(vercelOnly.rateLimitKey);
  });

  it('derives a stable domain-separated key from the server-only fallback', () => {
    const request = new Request('https://example.test/api/public/inquiries', {
      headers: { 'x-vercel-forwarded-for': '203.0.113.10' },
    });

    const first = createPublicSubmissionSecurityContext(request, 'too-short', fallbackSecret);
    const second = createPublicSubmissionSecurityContext(request, undefined, fallbackSecret);
    const directFallback = createPublicSubmissionSecurityContext(request, fallbackSecret, null);

    expect(first.rateLimitKey).toBe(second.rateLimitKey);
    expect(first.rateLimitKey).not.toBe(directFallback.rateLimitKey);
  });

  it('prefers a valid dedicated secret over the fallback', () => {
    const request = new Request('https://example.test/api/public/inquiries', {
      headers: { 'x-vercel-forwarded-for': '203.0.113.10' },
    });

    const withFallback = createPublicSubmissionSecurityContext(request, secret, fallbackSecret);
    const dedicatedOnly = createPublicSubmissionSecurityContext(request, secret, null);

    expect(withFallback.rateLimitKey).toBe(dedicatedOnly.rateLimitKey);
  });

  it('rejects absent or weak dedicated and fallback secrets', () => {
    const request = new Request('https://example.test/api/public/inquiries');

    expect(() => createPublicSubmissionSecurityContext(request, 'too-short', 'also-short')).toThrow(
      'Public submission rate limiting requires PUBLIC_FORM_RATE_LIMIT_SECRET or a valid server-only fallback.',
    );
  });
});
