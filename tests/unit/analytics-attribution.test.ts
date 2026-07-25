import { afterEach, describe, expect, it } from 'vitest';
import {
  getAttribution,
  getOutreachRef,
  isValidRef,
  parseAttribution,
  persistAnalyticsAttribution,
  rememberEntryAttribution,
  resetEntryAttribution,
  sanitizeUrl,
} from '@/lib/analytics/attribution';

afterEach(() => {
  window.localStorage.clear();
  window.sessionStorage.clear();
  resetEntryAttribution();
});

/** Serialize every key/value across both storages for PII assertions. */
function dumpStorage(): string {
  const parts: string[] = [];
  for (const storage of [window.localStorage, window.sessionStorage]) {
    for (let i = 0; i < storage.length; i += 1) {
      const key = storage.key(i);
      if (key) {
        parts.push(`${key}=${storage.getItem(key)}`);
      }
    }
  }
  return parts.join('&');
}

describe('parseAttribution', () => {
  it('keeps only approved UTM params and a valid ref', () => {
    const result = parseAttribution(
      'utm_source=messenger&utm_medium=direct&utm_campaign=outreach&utm_content=lead_7KQ2&utm_term=civil&ref=7KQ2&evil=drop&fbclid=abc',
    );
    expect(result).toEqual({
      utm_source: 'messenger',
      utm_medium: 'direct',
      utm_campaign: 'outreach',
      utm_content: 'lead_7kq2',
      utm_term: 'civil',
      ref: '7KQ2',
    });
  });

  it('accepts legacy lead links but rewrites them to the safe ref key', () => {
    expect(parseAttribution('lead=7KQ2&utm_source=Direct Outreach')).toEqual({
      ref: '7KQ2',
      utm_source: 'direct-outreach',
    });
    expect(sanitizeUrl('/book?lead=7KQ2&name=drop')).toBe('/book?ref=7KQ2');
  });

  it('drops an invalid (non-opaque) ref', () => {
    expect(parseAttribution('ref=client@example.com').ref).toBeUndefined();
    expect(parseAttribution('ref=+639681841001').ref).toBeUndefined();
    expect(parseAttribution('ref=' + 'a'.repeat(65)).ref).toBeUndefined();
  });

  it('returns empty for no input', () => {
    expect(parseAttribution(null)).toEqual({});
    expect(parseAttribution('')).toEqual({});
  });
});

describe('isValidRef', () => {
  it('accepts opaque tokens only', () => {
    expect(isValidRef('7KQ2')).toBe(true);
    expect(isValidRef('lead_7KQ2-x')).toBe(true);
    expect(isValidRef('a@b.com')).toBe(false);
    expect(isValidRef('has space')).toBe(false);
    expect(isValidRef('')).toBe(false);
    expect(isValidRef(1234 as unknown)).toBe(false);
  });
});

describe('sanitizeUrl', () => {
  it('strips unknown query params and the fragment from an absolute URL', () => {
    expect(
      sanitizeUrl('https://battletested.vercel.app/book?utm_source=messenger&foo=bar&ref=7KQ2#section'),
    ).toBe('https://battletested.vercel.app/book?utm_source=messenger&ref=7KQ2');
  });

  it('drops an invalid ref during sanitization', () => {
    expect(sanitizeUrl('https://x.test/?ref=a@b.com&utm_medium=direct')).toBe(
      'https://x.test/?utm_medium=direct',
    );
  });

  it('sanitizes a bare pathname with a query string', () => {
    expect(sanitizeUrl('/book?ref=7KQ2&secret=1')).toBe('/book?ref=7KQ2');
    expect(sanitizeUrl('/book')).toBe('/book');
  });
});

describe('consent-gated persistence', () => {
  it('does NOT persist analytics attribution before consent', () => {
    rememberEntryAttribution('utm_source=messenger&utm_campaign=outreach&ref=7KQ2');

    // No analytics stores are written before consent.
    expect(window.localStorage.getItem('ba.analytics.first_touch')).toBeNull();
    expect(window.sessionStorage.getItem('ba.analytics.session')).toBeNull();

    // Attribution is still available in memory for post-consent code.
    expect(getAttribution()).toMatchObject({ utm_source: 'messenger', ref: '7KQ2' });
  });

  it('persists only the opaque lead ref before consent (documented exception)', () => {
    rememberEntryAttribution('utm_source=messenger&ref=7KQ2&email=a@b.com');

    // Only the anonymous ref is persisted, for first-party lead attribution.
    expect(window.sessionStorage.getItem('ba.lead.ref')).toBe('7KQ2');
    expect(getOutreachRef()).toBe('7KQ2');

    // No analytics attribution (UTM) and nothing personal is stored pre-consent.
    expect(window.localStorage.getItem('ba.analytics.first_touch')).toBeNull();
    expect(window.sessionStorage.getItem('ba.analytics.session')).toBeNull();

    const dump = dumpStorage();
    expect(dump).not.toContain('@');
    expect(dump).not.toContain('messenger');
  });

  it('persists first-touch + session attribution only after consent', () => {
    rememberEntryAttribution('utm_source=messenger&ref=7KQ2');
    persistAnalyticsAttribution('utm_source=messenger&ref=7KQ2');

    expect(window.localStorage.getItem('ba.analytics.first_touch')).toContain('messenger');
    expect(window.sessionStorage.getItem('ba.analytics.session')).toContain('messenger');
    expect(getAttribution()).toMatchObject({ utm_source: 'messenger', ref: '7KQ2' });
    expect(getOutreachRef()).toBe('7KQ2');
  });

  it('keeps first-touch stable across a later visit', () => {
    rememberEntryAttribution('utm_source=messenger&ref=7KQ2');
    persistAnalyticsAttribution('utm_source=messenger&ref=7KQ2');

    // Simulate a later navigation with different attribution.
    resetEntryAttribution();
    rememberEntryAttribution('utm_source=google');
    persistAnalyticsAttribution('utm_source=google');

    const firstTouch = window.localStorage.getItem('ba.analytics.first_touch') ?? '';
    expect(firstTouch).toContain('messenger'); // first-touch not overwritten
    expect(getAttribution().utm_source).toBe('google'); // session reflects newest
    expect(getOutreachRef()).toBe('7KQ2'); // lead ref preserved
  });
});
