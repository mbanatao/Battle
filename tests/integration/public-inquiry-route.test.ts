// @vitest-environment node

import { beforeEach, describe, expect, it, vi } from 'vitest';

const { getAdminClientMock, rpcMock, securityContextMock } = vi.hoisted(() => ({
  getAdminClientMock: vi.fn(),
  rpcMock: vi.fn(),
  securityContextMock: vi.fn(),
}));

vi.mock('@/lib/supabase/admin', () => ({
  getSupabaseAdminClient: getAdminClientMock,
}));

vi.mock('@/lib/security/public-submission', () => ({
  PUBLIC_INQUIRY_CONSENT_VERSION: 'inquiry-consent-review-v1',
  createPublicSubmissionSecurityContext: securityContextMock,
}));

import { POST } from '@/app/api/public/inquiries/route';

const validPayload = {
  firmSlug: 'batalla-associates',
  fullName: 'Synthetic Client',
  email: 'client@example.test',
  phone: '',
  preferredContact: 'email',
  subject: 'Synthetic legal inquiry',
  message: 'This is a fictional inquiry used only for automated testing.',
  consent: true,
  website: '',
};

const idempotencyKey = '90000000-0000-4000-8000-000000000001';
const publicReference = 'INQ-A1B2C3D4E5F60708';

function inquiryRequest(payload: unknown = validPayload, headers?: HeadersInit) {
  return new Request('http://localhost/api/public/inquiries', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Idempotency-Key': idempotencyKey,
      ...headers,
    },
    body: JSON.stringify(payload),
  });
}

describe('POST /api/public/inquiries', () => {
  beforeEach(() => {
    rpcMock.mockReset();
    getAdminClientMock.mockReset();
    securityContextMock.mockReset();
    getAdminClientMock.mockReturnValue({ rpc: rpcMock });
    securityContextMock.mockReturnValue({
      rateLimitKey: 'a'.repeat(64),
      requestId: '90000000-0000-4000-8000-000000000002',
    });
  });

  it('validates input and calls the service-only public inquiry RPC', async () => {
    rpcMock.mockResolvedValue({
      data: { public_reference: publicReference, replayed: false, status: 'accepted' },
      error: null,
    });

    const response = await POST(inquiryRequest());

    expect(response.status).toBe(201);
    await expect(response.json()).resolves.toEqual({
      message: 'Inquiry received.',
      reference: publicReference,
    });
    expect(response.headers.get('cache-control')).toBe('no-store');
    expect(response.headers.get('x-request-id')).toBe('90000000-0000-4000-8000-000000000002');
    expect(rpcMock).toHaveBeenCalledWith('submit_public_inquiry', {
      p_analytics_opt_in: false,
      p_consent: true,
      p_consent_version: 'inquiry-consent-review-v1',
      p_email: 'client@example.test',
      p_firm_slug: 'batalla-associates',
      p_full_name: 'Synthetic Client',
      p_idempotency_key: idempotencyKey,
      p_landing_page: null,
      p_message: 'This is a fictional inquiry used only for automated testing.',
      p_outreach_ref: null,
      p_phone: null,
      p_preferred_contact: 'email',
      p_rate_limit_key: 'a'.repeat(64),
      p_request_id: '90000000-0000-4000-8000-000000000002',
      p_subject: 'Synthetic legal inquiry',
      p_utm_campaign: null,
      p_utm_content: null,
      p_utm_medium: null,
      p_utm_source: null,
      p_utm_term: null,
    });
  });

  it('returns the same public reference for an idempotent replay', async () => {
    rpcMock.mockResolvedValue({
      data: { public_reference: publicReference, replayed: true, status: 'accepted' },
      error: null,
    });

    const response = await POST(inquiryRequest());

    expect(response.status).toBe(200);
    await expect(response.json()).resolves.toMatchObject({ reference: publicReference });
  });

  it('rejects malformed input before creating a Supabase client', async () => {
    const response = await POST(inquiryRequest({ ...validPayload, consent: false }));

    expect(response.status).toBe(422);
    expect(getAdminClientMock).not.toHaveBeenCalled();
    expect(securityContextMock).not.toHaveBeenCalled();
  });

  it('rejects a missing idempotency key before creating a Supabase client', async () => {
    const request = new Request('http://localhost/api/public/inquiries', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(validPayload),
    });

    const response = await POST(request);

    expect(response.status).toBe(400);
    expect(getAdminClientMock).not.toHaveBeenCalled();
  });

  it('does not reveal database errors to the public caller', async () => {
    const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    rpcMock.mockResolvedValue({ data: null, error: { code: '42501' } });

    const response = await POST(inquiryRequest());

    expect(response.status).toBe(503);
    await expect(response.json()).resolves.toEqual({
      message: 'The inquiry could not be submitted right now.',
    });
    expect(errorSpy).toHaveBeenCalledWith('Public inquiry insert failed', '42501');
    errorSpy.mockRestore();
  });

  it('returns a retry window when the database limit is reached', async () => {
    rpcMock.mockResolvedValue({
      data: { retry_after_seconds: 321, status: 'rate_limited' },
      error: null,
    });

    const response = await POST(inquiryRequest());

    expect(response.status).toBe(429);
    expect(response.headers.get('retry-after')).toBe('321');
    await expect(response.json()).resolves.toEqual({
      message: 'Please wait before submitting another inquiry.',
    });
  });

  it('silently accepts the honeypot without writing to the database', async () => {
    const response = await POST(inquiryRequest({ ...validPayload, website: 'bot-filled-field' }));

    expect(response.status).toBe(200);
    await expect(response.json()).resolves.toEqual({ message: 'Inquiry received.' });
    expect(getAdminClientMock).not.toHaveBeenCalled();
    expect(securityContextMock).not.toHaveBeenCalled();
  });
});
