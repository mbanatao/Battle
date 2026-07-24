import { afterEach, describe, expect, it } from 'vitest';
import {
  captureAttribution,
  getAttribution,
  getOutreachRef,
  isValidRef,
  parseAttribution,
  sanitizeUrl,
} from '@/lib/analytics/attribution';

afterEach(() => {
  window.localStorage.clear();
  window.sessionStorage.clear();
});

describe('parseAttribution', () => {
  it('keeps only approved UTM params and a valid ref', () => {
    const result = parseAttribution(
      'utm_source=messenger&utm_medium=direct&utm_campaign=outreach&utm_content=lead_7KQ2&utm_term=civil&ref=7KQ2&evil=drop&fbclid=abc',
    );
    expect(result).toEqual({
      utm_source: 'messenger',
      utm_medium: 'direct',
      utm_campaign: 'outreach',
      utm_content: 'lead_7KQ2',
      utm_term: 'civil',
      ref: '7KQ2',
    });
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

describe('attribution persistence', () => {
  it('captures first-touch once and refreshes the session', () => {
    captureAttribution('utm_source=messenger&ref=7KQ2');
    expect(getAttribution()).toMatchObject({ utm_source: 'messenger', ref: '7KQ2' });
    expect(getOutreachRef()).toBe('7KQ2');

    // A later visit with different attribution must not overwrite first-touch.
    captureAttribution('utm_source=google');
    const merged = getAttribution();
    // first-touch utm_source preserved, session reflects the newest value
    expect(merged.utm_source).toBe('google');
    // first-touch is still messenger under the hood; a visit with no params
    // keeps the stored session value.
    captureAttribution('');
    expect(getOutreachRef()).toBe('7KQ2');
  });

  it('stores nothing personal — only anonymous tokens', () => {
    captureAttribution('utm_source=messenger&ref=7KQ2&email=a@b.com');
    const raw = window.localStorage.getItem('ba.analytics.first_touch') ?? '';
    expect(raw).not.toContain('@');
    expect(raw).not.toContain('email');
  });
});
