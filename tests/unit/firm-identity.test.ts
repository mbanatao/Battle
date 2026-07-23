import { describe, expect, it } from 'vitest';
import {
  APPROVED_SERVICES,
  CALL_OFFICE_TEL_HREF,
  DIRECTIONS_HREF,
  EMAIL_MAILTO_HREF,
  FIRM_ADDRESS_ONE_LINE,
  FIRM_IDENTITY,
  buildFirmStructuredData,
} from '@/lib/firm/identity';

// These assertions lock the public identity to the owner-approved record in
// docs/30_VERIFIED_PUBLIC_CONTACT_DETAILS.md. Changing any value requires a
// newer written decision, not a silent code edit.

describe('verified firm identity', () => {
  it('uses the exact approved official name', () => {
    expect(FIRM_IDENTITY.officialName).toBe(
      'Batalla & Associates, Law & Business Offices',
    );
  });

  it('never uses a historical name variation', () => {
    const forbidden = [
      'Batalla Law Office',
      'Batalla & Associates Law Office',
    ];
    for (const name of forbidden) {
      expect(FIRM_IDENTITY.officialName).not.toBe(name);
    }
  });

  it('uses the one canonical address and no historical address', () => {
    expect(FIRM_IDENTITY.address.line1).toBe('1371 Capt. Apolinario Street');
    expect(FIRM_IDENTITY.address.barangay).toBe('Bangkal');
    expect(FIRM_IDENTITY.address.city).toBe('Makati City');
    expect(FIRM_ADDRESS_ONE_LINE).toBe(
      '1371 Capt. Apolinario Street, Barangay Bangkal, Makati City, Philippines',
    );

    const historical = [
      'Executive Building Center',
      'Jupiter Street',
      'Alfaro Place',
      'Leviste Street',
    ];
    for (const fragment of historical) {
      expect(FIRM_ADDRESS_ONE_LINE).not.toContain(fragment);
    }
  });

  it('publishes the exact approved telephone numbers and email', () => {
    expect(FIRM_IDENTITY.landline.display).toBe('8186 0356');
    expect(FIRM_IDENTITY.mobile.display).toBe('0968 184 1001');
    expect(FIRM_IDENTITY.mobile.e164).toBe('+639681841001');
    expect(FIRM_IDENTITY.email).toBe('lawbatalla@gmail.com');
  });

  it('targets the mobile number for the direct Call the Office link', () => {
    expect(CALL_OFFICE_TEL_HREF).toBe('tel:+639681841001');
    expect(EMAIL_MAILTO_HREF).toBe('mailto:lawbatalla@gmail.com');
    expect(DIRECTIONS_HREF).toContain('1371%20Capt.%20Apolinario%20Street');
  });

  it('exposes exactly the four approved service headings in order', () => {
    expect(APPROVED_SERVICES.map((service) => service.heading)).toEqual([
      'Legal Consultation',
      'Document Review and Preparation',
      'Notarial and Document-Related Inquiries',
      'Civil and Other Legal Matters',
    ]);
  });

  it('builds structured data using only approved facts', () => {
    const data = buildFirmStructuredData('https://example.test');
    expect(data['@type']).toBe('LegalService');
    expect(data.name).toBe('Batalla & Associates, Law & Business Offices');
    expect(data.telephone).toBe('+639681841001');
    expect(data.availableService).toHaveLength(4);
    // No unapproved marketing claims.
    expect(JSON.stringify(data)).not.toContain('aggregateRating');
    expect(JSON.stringify(data)).not.toContain('award');
  });
});
