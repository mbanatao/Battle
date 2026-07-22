const SAFE_HOST_PATTERN = /^(?:localhost|127\.0\.0\.1)(?::\d{1,5})?$|^[a-z0-9](?:[a-z0-9.-]*[a-z0-9])?(?::\d{1,5})?$/i;

function normalizedHttpOrigin(value: string | null | undefined): string | null {
  if (!value) return null;

  try {
    const url = new URL(value.includes('://') ? value : `https://${value}`);
    if (!['http:', 'https:'].includes(url.protocol)) return null;
    if (!SAFE_HOST_PATTERN.test(url.host)) return null;
    return url.origin;
  } catch {
    return null;
  }
}

function requestOriginAllowed(origin: string): boolean {
  const { hostname } = new URL(origin);
  return (
    hostname === 'localhost'
    || hostname === '127.0.0.1'
    || hostname.endsWith('.vercel.app')
  );
}

function requestProtocolForHost(host: string, forwardedProtocol?: string | null): 'http' | 'https' {
  const hostname = host.split(':')[0].toLowerCase();
  if (hostname === 'localhost' || hostname === '127.0.0.1') return 'http';
  return forwardedProtocol === 'http' ? 'http' : 'https';
}

export function resolveApplicationOrigin({
  configuredOrigin,
  requestHost,
  requestProtocol,
  vercelProductionHost,
}: {
  configuredOrigin?: string | null;
  requestHost?: string | null;
  requestProtocol?: string | null;
  vercelProductionHost?: string | null;
}): string {
  const configured = normalizedHttpOrigin(configuredOrigin);
  if (configured) return configured;

  const requestOrigin = normalizedHttpOrigin(
    requestHost
      ? `${requestProtocolForHost(requestHost, requestProtocol)}://${requestHost}`
      : null,
  );
  if (requestOrigin && requestOriginAllowed(requestOrigin)) return requestOrigin;

  const vercelOrigin = normalizedHttpOrigin(vercelProductionHost);
  if (vercelOrigin) return vercelOrigin;

  return 'http://localhost:3000';
}

export function buildAuthenticatedFolderUrl(origin: string, folderId: string): string {
  const url = new URL(`/dashboard/folders/${encodeURIComponent(folderId)}`, origin);
  return url.toString();
}
