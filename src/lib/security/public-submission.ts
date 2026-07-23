import { createHmac, randomUUID } from 'node:crypto';

const MINIMUM_RATE_LIMIT_SECRET_LENGTH = 32;
const SUPABASE_FALLBACK_CONTEXT = 'battle:public-inquiry-rate-limit:v1';

export const PUBLIC_INQUIRY_CONSENT_VERSION = 'inquiry-consent-review-v1';

export interface PublicSubmissionSecurityContext {
  rateLimitKey: string;
  requestId: string;
}

export function createPublicSubmissionSecurityContext(
  request: Request,
  secret?: string,
  fallbackSecret = process.env.SUPABASE_SECRET_KEY ?? process.env.SUPABASE_SERVICE_ROLE_KEY,
): PublicSubmissionSecurityContext {
  const explicitSecretSupplied = secret !== undefined;
  const configuredSecret = secret ?? process.env.PUBLIC_FORM_RATE_LIMIT_SECRET;
  const rateLimitSecret = resolveRateLimitSecret(
    configuredSecret,
    fallbackSecret,
    explicitSecretSupplied,
  );

  const sourceAddress = getSourceAddress(request);
  const rateLimitKey = createHmac('sha256', rateLimitSecret)
    .update(`public-inquiry:${sourceAddress}`)
    .digest('hex');

  return {
    rateLimitKey,
    requestId: randomUUID(),
  };
}

function resolveRateLimitSecret(
  configuredSecret: string | undefined,
  fallbackSecret: string | undefined,
  explicitSecretSupplied: boolean,
): string {
  if (configuredSecret && configuredSecret.length >= MINIMUM_RATE_LIMIT_SECRET_LENGTH) {
    return configuredSecret;
  }

  if (
    !explicitSecretSupplied
    && fallbackSecret
    && fallbackSecret.length >= MINIMUM_RATE_LIMIT_SECRET_LENGTH
  ) {
    return createHmac('sha256', fallbackSecret)
      .update(SUPABASE_FALLBACK_CONTEXT)
      .digest('hex');
  }

  throw new Error('PUBLIC_FORM_RATE_LIMIT_SECRET must contain at least 32 characters.');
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
