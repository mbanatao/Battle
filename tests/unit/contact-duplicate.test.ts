import { describe, expect, it } from 'vitest';
import {
  type DuplicateCandidate,
  contactHint,
  hasSearchableContact,
  normalizeEmail,
  normalizeName,
  normalizePhone,
} from '@/lib/secretary/contact-duplicate';

describe('contact-duplicate normalization', () => {
  it('normalizes names by lowercasing and collapsing whitespace', () => {
    expect(normalizeName('  Maria   Santos ')).toBe('maria santos');
    expect(normalizeName('JOSE\tReyes')).toBe('jose reyes');
  });

  it('normalizes phone numbers to digits only', () => {
    expect(normalizePhone('(0917) 123-4567')).toBe('09171234567');
    expect(normalizePhone('+63 917 123 4567')).toBe('639171234567');
    expect(normalizePhone('none')).toBe('');
  });

  it('normalizes emails by trimming and lowercasing', () => {
    expect(normalizeEmail('  MARIA.SANTOS@Example.COM ')).toBe('maria.santos@example.com');
  });
});

describe('hasSearchableContact', () => {
  it('is true when the name alone is meaningful', () => {
    expect(hasSearchableContact('Jo')).toBe(true);
  });

  it('is true when only a phone or email carries signal', () => {
    expect(hasSearchableContact('', '0917')).toBe(true);
    expect(hasSearchableContact('', undefined, 'a@b')).toBe(true);
  });

  it('is false when nothing meaningful is present (mirrors the RPC guard)', () => {
    expect(hasSearchableContact('a')).toBe(false);
    expect(hasSearchableContact('', '12', 'ab')).toBe(false);
    expect(hasSearchableContact('')).toBe(false);
  });
});

describe('contactHint', () => {
  const base: DuplicateCandidate = {
    id: 'c1',
    display_name: 'Maria Santos',
    contact_type: 'person',
    email: null,
    phone: null,
    match_reason: 'Same name',
    score: 0.9,
  };

  it('joins the available phone and email into one non-sensitive line', () => {
    expect(contactHint({ ...base, phone: '0917', email: 'm@x.test' })).toBe('0917 · m@x.test');
  });

  it('omits missing parts and never leaves stray separators', () => {
    expect(contactHint({ ...base, phone: '0917' })).toBe('0917');
    expect(contactHint({ ...base, email: '  ' })).toBe('');
  });
});
