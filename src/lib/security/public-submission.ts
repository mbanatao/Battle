import { createHmac, randomUUID } from 'node:crypto';

const MINIMUM_RATE_LIMIT_SECRET_LENGTH = 32;

export const PUBLIC_INQUIRY_CONSENT_VERSION = 'inquiry-consent-review-v1';

export interface PublicSubmissionSecurityContext {
  rateLimitKey: string;
  requestId: string;
}

export function createPublicSubmissionSecurityContext(
  request: Request,
  secret = process.env.PUBLIC_FORM_RATE_LIMIT_SECRET,
): PublicSubmissionSecurityContext {
  if (!secret || secret.length < MINIMUM_RATE_LIMIT_SECRET_LENGTH) {
    throw new Error('PUBLIC_FORM_RATE_LIMIT_SECRET must contain at least 32 characters.');
  }

  const sourceAddress = getSourceAddress(request);
  const rateLimitKey = createHmac('sha256', secret)
    .update(`public-inquiry:${sourceAddress}`)
    .digest('hex');

  return {
    rateLimitKey,
    requestId: randomUUID(),
  };
}

function getSourceAddress(request: Request) {
  const forwardedAddress =
    request.headers.get('x-vercel-forwarded-for') ??
    request.headers.get('x-forwarded-for') ??
    request.headers.get('x-real-ip');

  if (!forwardedAddress) {
    return 'unavailable';
  }

  const firstAddress = forwardedAddress.split(',')[0]?.trim();
  return firstAddress || 'unavailable';
}
