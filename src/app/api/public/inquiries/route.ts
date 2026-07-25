import { NextResponse } from 'next/server';
import { z } from 'zod';
import {
  createPublicSubmissionSecurityContext,
  PUBLIC_INQUIRY_CONSENT_VERSION,
} from '@/lib/security/public-submission';
import { getSupabaseAdminClient } from '@/lib/supabase/admin';
import { inquirySchema } from '@/lib/validation/public-forms';

export const dynamic = 'force-dynamic';

const idempotencyKeySchema = z.string().uuid();

interface InquiryRpcResult {
  public_reference?: unknown;
  replayed?: unknown;
  retry_after_seconds?: unknown;
  status?: unknown;
}

export async function POST(request: Request) {
  let body: unknown;

  try {
    body = await request.json();
  } catch {
    return publicResponse({ message: 'Invalid request body.' }, { status: 400 });
  }

  const parsed = inquirySchema.safeParse(body);
  if (!parsed.success) {
    return publicResponse({ message: 'Please review the required fields.' }, { status: 422 });
  }

  if (parsed.data.website) {
    return publicResponse({ message: 'Inquiry received.' });
  }

  const idempotencyKey = idempotencyKeySchema.safeParse(request.headers.get('idempotency-key'));
  if (!idempotencyKey.success) {
    return publicResponse({ message: 'A valid submission key is required.' }, { status: 400 });
  }

  try {
    const securityContext = createPublicSubmissionSecurityContext(request);
    const supabase = getSupabaseAdminClient();
    const { data, error } = await supabase.rpc('submit_public_inquiry', {
      p_consent: parsed.data.consent,
      p_consent_version: PUBLIC_INQUIRY_CONSENT_VERSION,
      p_email: parsed.data.email,
      p_firm_slug: parsed.data.firmSlug,
      p_full_name: parsed.data.fullName,
      p_idempotency_key: idempotencyKey.data,
      p_message: parsed.data.message,
      p_phone: parsed.data.phone,
      p_preferred_contact: parsed.data.preferredContact,
      p_rate_limit_key: securityContext.rateLimitKey,
      p_request_id: securityContext.requestId,
      p_subject: parsed.data.subject,
      p_outreach_ref: parsed.data.outreachRef,
      p_utm_source: parsed.data.utmSource,
      p_utm_medium: parsed.data.utmMedium,
      p_utm_campaign: parsed.data.utmCampaign,
      p_utm_content: parsed.data.utmContent,
      p_utm_term: parsed.data.utmTerm,
      p_landing_page: parsed.data.landingPage,
      p_analytics_opt_in: parsed.data.analyticsOptIn,
    });

    if (error) {
      console.error('Public inquiry insert failed', error.code);
      return publicResponse(
        { message: 'The inquiry could not be submitted right now.' },
        { requestId: securityContext.requestId, status: 503 },
      );
    }

    const result = parseRpcResult(data);
    if (result?.status === 'rate_limited') {
      const retryAfter = normalizeRetryAfter(result.retry_after_seconds);
      return publicResponse(
        { message: 'Please wait before submitting another inquiry.' },
        { requestId: securityContext.requestId, retryAfter, status: 429 },
      );
    }

    if (result?.status !== 'accepted' || typeof result.public_reference !== 'string') {
      console.error('Public inquiry insert returned an invalid result');
      return publicResponse(
        { message: 'The inquiry could not be submitted right now.' },
        { requestId: securityContext.requestId, status: 503 },
      );
    }

    return publicResponse(
      {
        message: 'Inquiry received.',
        reference: result.public_reference,
      },
      {
        requestId: securityContext.requestId,
        status: result.replayed === true ? 200 : 201,
      },
    );
  } catch (error) {
    console.error('Public inquiry route failed', error instanceof Error ? error.message : 'Unknown error');
    return publicResponse({ message: 'The inquiry service is not configured.' }, { status: 503 });
  }
}

function parseRpcResult(data: unknown): InquiryRpcResult | null {
  if (!data || typeof data !== 'object' || Array.isArray(data)) {
    return null;
  }

  return data as InquiryRpcResult;
}

function normalizeRetryAfter(value: unknown) {
  if (typeof value !== 'number' || !Number.isFinite(value)) {
    return 900;
  }

  return Math.min(86_400, Math.max(1, Math.ceil(value)));
}

function publicResponse(
  body: { message: string; reference?: string },
  options: { requestId?: string; retryAfter?: number; status: number } = { status: 200 },
) {
  const headers = new Headers({ 'Cache-Control': 'no-store' });

  if (options.requestId) {
    headers.set('X-Request-ID', options.requestId);
  }

  if (options.retryAfter) {
    headers.set('Retry-After', String(options.retryAfter));
  }

  return NextResponse.json(body, { headers, status: options.status });
}
