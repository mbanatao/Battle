import { createHash, createHmac, randomUUID } from 'node:crypto';

const MINIMUM_RATE_LIMIT_SECRET_LENGTH = 32;
const RATE_LIMIT_FALLBACK_DOMAIN = 'batalla-public-submission-rate-limit-v1';

export const PUBLIC_INQUIRY_CONSENT_VERSION = 'inquiry-consent-review-v1';

export interface PublicSubmissionSecurityContext {
  rateLimitKey: string;
  requestId: string;
}

export function createPublicSubmissionSecurityContext(
  request: Request,
  secret = process.env.PUBLIC_FORM_RATE_LIMIT_SECRET,
  fallbackSecret: string | null = process.env.SUPABASE_SERVICE_ROLE_KEY ?? null,
): PublicSubmissionSecurityContext {
  const rateLimitSecret = resolveRateLimitSecret(secret, fallbackSecret);
  const sourceAddress = getSourceAddress(request);
  const rateLimitKey = createHmac('sha256', rateLimitSecret)
    .update(`public-inquiry:${sourceAddress}`)
    .digest('hex');

  return {
    rateLimitKey,
    requestId: randomUUID(),
  };
}

function resolveRateLimitSecret(secret: string | undefined, fallbackSecret: string | null): string {
  if (secret && secret.length >= MINIMUM_RATE_LIMIT_SECRET_LENGTH) {
    return secret;
  }

  if (fallbackSecret && fallbackSecret.length >= MINIMUM_RATE_LIMIT_SECRET_LENGTH) {
    return createHash('sha256')
      .update(RATE_LIMIT_FALLBACK_DOMAIN)
      .update('\0')
      .update(fallbackSecret)
      .digest('hex');
  }

  throw new Error(
    'Public submission rate limiting requires PUBLIC_FORM_RATE_LIMIT_SECRET or a valid server-only fallback.',
  );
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
