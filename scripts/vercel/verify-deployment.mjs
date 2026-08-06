import assert from 'node:assert/strict';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

const REQUEST_TIMEOUT_MS = 20_000;
const MAX_REDIRECTS = 5;
const REDIRECT_STATUSES = new Set([301, 302, 303, 307, 308]);
const ALLOWED_EXACT_HOSTS = new Set([
  'battletested.vercel.app',
  'battle-mbanatao.vercel.app',
  'battle-git-main-mbanatao.vercel.app',
]);
const VERCEL_DEPLOYMENT_HOST = /^battle-[a-z0-9-]+-mbanatao(?:-dc676069)?\.vercel\.app$/;
const SENSITIVE_PATHS = new Set(['/login', '/portal/login']);
const REQUIRED_PATHS = ['/', '/login', '/portal/login'];
const SENSITIVE_ANALYTICS_MARKERS = [
  'posthog',
  '/_vercel/analytics/',
  '/_vercel/insights/',
  'va.vercel-scripts.com',
  'vitals.vercel-insights.com',
  'us.i.posthog.com',
  'eu.i.posthog.com',
];

export function assertAllowedDeploymentUrl(value) {
  if (!value) {
    throw new Error('DEPLOYMENT_URL is required.');
  }

  let url;
  try {
    url = new URL(value);
  } catch {
    throw new Error('DEPLOYMENT_URL must be a valid absolute URL.');
  }

  if (url.protocol !== 'https:') {
    throw new Error('Battle deployments must use HTTPS.');
  }
  if (url.username || url.password) {
    throw new Error('Battle deployment URLs must not contain credentials.');
  }
  if (url.port) {
    throw new Error(`Battle deployment URLs must use the standard HTTPS port: ${url.port}`);
  }

  const host = url.hostname.toLowerCase();
  if (!ALLOWED_EXACT_HOSTS.has(host) && !VERCEL_DEPLOYMENT_HOST.test(host)) {
    throw new Error(`Untrusted Battle deployment host: ${host}`);
  }

  return url;
}

export function resolveTrustedRedirect(currentUrlValue, location) {
  if (!location) {
    throw new Error('Deployment redirect did not include a Location header.');
  }

  const currentUrl = assertAllowedDeploymentUrl(currentUrlValue);
  let redirectUrl;
  try {
    redirectUrl = new URL(location, currentUrl);
  } catch {
    throw new Error('Deployment redirect Location is invalid.');
  }

  return assertAllowedDeploymentUrl(redirectUrl);
}

export function findSensitiveAnalyticsMarkers(html) {
  const normalized = html.toLowerCase();
  return SENSITIVE_ANALYTICS_MARKERS.filter((marker) => normalized.includes(marker));
}

function deploymentHeaders() {
  const headers = {
    accept: 'text/html,application/xhtml+xml',
    'user-agent': 'BattleDeploymentVerifier/1.0',
  };
  const bypassSecret = process.env.VERCEL_AUTOMATION_BYPASS_SECRET?.trim();
  if (bypassSecret) {
    headers['x-vercel-protection-bypass'] = bypassSecret;
  }
  return headers;
}

async function fetchWithTrustedRedirects(initialUrl, signal) {
  let currentUrl = assertAllowedDeploymentUrl(initialUrl);

  for (let redirectCount = 0; redirectCount <= MAX_REDIRECTS; redirectCount += 1) {
    const response = await fetch(currentUrl, {
      headers: deploymentHeaders(),
      redirect: 'manual',
      signal,
    });

    if (!REDIRECT_STATUSES.has(response.status)) {
      return { response, finalUrl: currentUrl };
    }

    if (redirectCount === MAX_REDIRECTS) {
      throw new Error(`Deployment exceeded ${MAX_REDIRECTS} trusted redirects.`);
    }

    currentUrl = resolveTrustedRedirect(currentUrl, response.headers.get('location'));
  }

  throw new Error('Deployment redirect verification ended unexpectedly.');
}

async function fetchHtml(baseUrl, path) {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);
  const startedAt = Date.now();

  try {
    const initialUrl = assertAllowedDeploymentUrl(new URL(path, baseUrl.origin));
    const { response, finalUrl } = await fetchWithTrustedRedirects(initialUrl, controller.signal);

    if ((response.status === 401 || response.status === 403) && !process.env.VERCEL_AUTOMATION_BYPASS_SECRET) {
      throw new Error(
        `Deployment protection blocked ${path}. Configure the Vercel automation bypass and GitHub secret before protecting previews.`,
      );
    }
    if (!response.ok) {
      throw new Error(`Deployment path ${path} returned HTTP ${response.status}.`);
    }

    const contentType = response.headers.get('content-type') ?? '';
    if (!contentType.toLowerCase().includes('text/html')) {
      throw new Error(`Deployment path ${path} did not return HTML.`);
    }

    const html = await response.text();
    if (SENSITIVE_PATHS.has(path)) {
      const markers = findSensitiveAnalyticsMarkers(html);
      if (markers.length > 0) {
        throw new Error(
          `Sensitive route ${path} contains prohibited browser analytics markers: ${markers.join(', ')}`,
        );
      }
    }

    return {
      path,
      status: response.status,
      durationMs: Date.now() - startedAt,
      finalHost: finalUrl.hostname,
    };
  } finally {
    clearTimeout(timeout);
  }
}

export async function verifyDeployment(baseUrlValue) {
  const baseUrl = assertAllowedDeploymentUrl(baseUrlValue);
  const results = [];

  for (const path of REQUIRED_PATHS) {
    const result = await fetchHtml(baseUrl, path);
    results.push(result);
    console.log(
      JSON.stringify({
        event: 'battle_vercel_deployment_check',
        deploymentSha: process.env.DEPLOYMENT_SHA || 'unknown',
        environment: process.env.DEPLOYMENT_ENVIRONMENT || 'unknown',
        ...result,
      }),
    );
  }

  return results;
}

export function runSelfTests() {
  assert.equal(assertAllowedDeploymentUrl('https://battletested.vercel.app').hostname, 'battletested.vercel.app');
  assert.equal(
    assertAllowedDeploymentUrl('https://battle-git-feat-mobile-mbanatao.vercel.app/login').hostname,
    'battle-git-feat-mobile-mbanatao.vercel.app',
  );
  assert.equal(
    assertAllowedDeploymentUrl('https://battle-q329sndva-mbanatao-dc676069.vercel.app/login').hostname,
    'battle-q329sndva-mbanatao-dc676069.vercel.app',
  );
  assert.equal(assertAllowedDeploymentUrl('https://battletested.vercel.app:443').port, '');
  assert.throws(() => assertAllowedDeploymentUrl('http://battletested.vercel.app'), /HTTPS/);
  assert.throws(
    () => assertAllowedDeploymentUrl('https://battletested.vercel.app:8443'),
    /standard HTTPS port/,
  );
  assert.throws(
    () => assertAllowedDeploymentUrl('https://battle-mbanatao.vercel.app.evil.example'),
    /Untrusted/,
  );
  assert.throws(
    () => assertAllowedDeploymentUrl('https://battle-q329sndva-mbanatao-evil.vercel.app'),
    /Untrusted/,
  );
  assert.equal(
    resolveTrustedRedirect('https://battle-mbanatao.vercel.app/login', '/portal/login').pathname,
    '/portal/login',
  );
  assert.throws(
    () => resolveTrustedRedirect('https://battle-mbanatao.vercel.app/login', 'https://evil.example/steal'),
    /Untrusted/,
  );
  assert.throws(
    () => resolveTrustedRedirect('https://battle-mbanatao.vercel.app/login', null),
    /Location/,
  );
  assert.deepEqual(findSensitiveAnalyticsMarkers('<html>safe</html>'), []);
  assert.deepEqual(findSensitiveAnalyticsMarkers('<script src="/_vercel/insights/script.js"></script>'), [
    '/_vercel/insights/',
  ]);
  assert.deepEqual(findSensitiveAnalyticsMarkers('<script>window.POSTHOG_KEY="x"</script>'), ['posthog']);
  console.log('Vercel deployment verifier self-tests passed.');
}

async function main() {
  if (process.argv.includes('--self-test')) {
    runSelfTests();
    return;
  }
  await verifyDeployment(process.env.DEPLOYMENT_URL);
}

const entrypointUrl = process.argv[1] ? pathToFileURL(resolve(process.argv[1])).href : null;
if (entrypointUrl && import.meta.url === entrypointUrl) {
  main().catch((error) => {
    const message = error instanceof Error ? error.message : String(error);
    console.error(
      JSON.stringify({
        event: 'battle_vercel_deployment_check_failed',
        deploymentSha: process.env.DEPLOYMENT_SHA || 'unknown',
        environment: process.env.DEPLOYMENT_ENVIRONMENT || 'unknown',
        message,
      }),
    );
    process.exitCode = 1;
  });
}
