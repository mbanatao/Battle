import { describe, expect, it } from 'vitest';

import {
  DEFAULT_POSTHOG_HOST,
  normalizePostHogHost,
} from '@/lib/analytics/config';

describe('normalizePostHogHost', () => {
  it('converts a copied US dashboard or replay URL to the US ingestion host', () => {
    expect(
      normalizePostHogHost(
        'https://us.posthog.com/project/example/replay/session?t=361',
      ),
    ).toBe(DEFAULT_POSTHOG_HOST);
  });

  it('converts EU dashboard URLs to the EU ingestion host', () => {
    expect(normalizePostHogHost('https://eu.posthog.com/project/example')).toBe(
      'https://eu.i.posthog.com',
    );
  });

  it('preserves the first-party ingest path', () => {
    expect(normalizePostHogHost('/ingest')).toBe('/ingest');
  });

  it('preserves a valid HTTPS reverse-proxy path', () => {
    expect(
      normalizePostHogHost('https://analytics.example.com/ingest/?debug=1#test'),
    ).toBe('https://analytics.example.com/ingest');
  });

  it('falls back safely for empty, malformed, or insecure values', () => {
    expect(normalizePostHogHost(undefined)).toBe(DEFAULT_POSTHOG_HOST);
    expect(normalizePostHogHost('not a URL')).toBe(DEFAULT_POSTHOG_HOST);
    expect(normalizePostHogHost('http://us.i.posthog.com')).toBe(
      DEFAULT_POSTHOG_HOST,
    );
  });
});
