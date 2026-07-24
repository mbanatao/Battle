import { describe, expect, it } from 'vitest';
import { sanitizeEvent } from '@/lib/analytics/sanitize';

describe('sanitizeEvent (before_send)', () => {
  it('passes through a null event', () => {
    expect(sanitizeEvent(null)).toBeNull();
  });

  it('sanitizes URL-bearing properties', () => {
    const event = {
      properties: {
        $current_url: 'https://x.test/book?utm_source=messenger&secret=1&ref=7KQ2#x',
        $referrer: 'https://x.test/?token=abc',
        $pathname: '/book?token=abc',
      },
    };
    const result = sanitizeEvent(event);
    expect(result.properties.$current_url).toBe(
      'https://x.test/book?utm_source=messenger&ref=7KQ2',
    );
    expect(result.properties.$referrer).toBe('https://x.test/');
    expect(result.properties.$pathname).toBe('/book');
  });

  it('drops properties whose key looks like personal data', () => {
    const event = {
      properties: {
        email: 'a@b.com',
        phone: '09681841001',
        full_name: 'Synthetic Client',
        notes: 'confidential case detail',
        message: 'sensitive',
        case_description: 'sensitive',
        cta_location: 'hero',
        utm_source: 'messenger',
      },
    };
    const result = sanitizeEvent(event);
    expect(result.properties).not.toHaveProperty('email');
    expect(result.properties).not.toHaveProperty('phone');
    expect(result.properties).not.toHaveProperty('full_name');
    expect(result.properties).not.toHaveProperty('notes');
    expect(result.properties).not.toHaveProperty('message');
    expect(result.properties).not.toHaveProperty('case_description');
    // Safe properties survive.
    expect(result.properties.cta_location).toBe('hero');
    expect(result.properties.utm_source).toBe('messenger');
  });

  it('preserves SDK runtime keys but strips user-supplied token fields', () => {
    const event = {
      properties: {
        token: 'phc_public_project_token',
        distinct_id: 'anonymous-browser-id',
        $session_id: 'session-id',
        $insert_id: 'insert-id',
        auth_token: 'secret',
        reset_token: 'secret',
      },
      $set: { token: 'user-supplied-secret', keep: 'ok' },
    };

    const result = sanitizeEvent(event);
    expect(result.properties.token).toBe('phc_public_project_token');
    expect(result.properties.distinct_id).toBe('anonymous-browser-id');
    expect(result.properties.$session_id).toBe('session-id');
    expect(result.properties.$insert_id).toBe('insert-id');
    expect(result.properties).not.toHaveProperty('auth_token');
    expect(result.properties).not.toHaveProperty('reset_token');
    expect(result.$set).not.toHaveProperty('token');
    expect(result.$set.keep).toBe('ok');
  });

  it('redacts stray email-looking values under a non-PII key', () => {
    const event = { properties: { free_text: 'reach me at a@b.com please' } };
    const result = sanitizeEvent(event);
    expect(result.properties.free_text).toBe('[redacted]');
  });

  it('sanitizes the page URL in session-replay snapshot meta events', () => {
    const event = {
      event: '$snapshot',
      properties: {
        $snapshot_data: [
          { type: 4, data: { href: 'https://x.test/book?utm_source=fb&secret=1&ref=7KQ2#a', width: 800 } },
          { type: 2, data: { node: {} } }, // full snapshot, left untouched
        ],
      },
    };
    const result = sanitizeEvent(event);
    const meta = (result.properties.$snapshot_data as Array<{ type: number; data: { href?: string } }>)[0];
    expect(meta.data.href).toBe('https://x.test/book?utm_source=fb&ref=7KQ2');
  });

  it('also sanitizes $set and $set_once bags', () => {
    const event = {
      properties: {},
      $set: { email: 'a@b.com', keep: 'ok' },
      $set_once: { phone: '123', $current_url: 'https://x.test/?z=1' },
    };
    const result = sanitizeEvent(event);
    expect(result.$set).not.toHaveProperty('email');
    expect(result.$set.keep).toBe('ok');
    expect(result.$set_once).not.toHaveProperty('phone');
    expect(result.$set_once.$current_url).toBe('https://x.test/');
  });
});
