/**
 * Verified public identity, contact and service details for
 * Batalla & Associates, Law & Business Offices.
 *
 * SINGLE SOURCE OF TRUTH. Canonical record:
 *   docs/30_VERIFIED_PUBLIC_CONTACT_DETAILS.md (owner-confirmed 2026-07-20)
 *
 * Rules enforced here:
 *  - The official name, address, telephone numbers, email and the exact four
 *    service headings are used verbatim from the approved record.
 *  - One canonical address is used everywhere. Historical Executive Building
 *    Center, Jupiter Street, Alfaro Place and Leviste Street values must not
 *    reappear.
 *  - The mobile number is the direct `tel:` target until the final landline
 *    area-code format is confirmed during device testing.
 *  - No broader practice-area claims, biographies, credentials, testimonials
 *    or case-result claims are introduced here; each requires separate written
 *    approval.
 */

export const FIRM_IDENTITY = {
  /** Official office name — use exactly as written on all public surfaces. */
  officialName: 'Batalla & Associates, Law & Business Offices',
  /** Short name for tight UI (still never a historical variation). */
  shortName: 'Batalla & Associates',
  tagline: 'Law & Business Offices',
  address: {
    line1: '1371 Capt. Apolinario Street',
    barangay: 'Bangkal',
    city: 'Makati City',
    country: 'Philippines',
  },
  landline: {
    display: '8186 0356',
    raw: '81860356',
  },
  mobile: {
    display: '0968 184 1001',
    e164: '+639681841001',
  },
  email: 'lawbatalla@gmail.com',
} as const;

/**
 * The exact four owner-approved public service headings.
 * Broader or more specific service claims require separate written approval.
 */
export const APPROVED_SERVICES = [
  {
    key: 'legal_consultation',
    heading: 'Legal Consultation',
    summary:
      'Talk with the office about a legal concern and understand the options before deciding what to do.',
  },
  {
    key: 'document_review_and_preparation',
    heading: 'Document Review and Preparation',
    summary:
      'Have documents read, explained and prepared carefully so they say exactly what they should.',
  },
  {
    key: 'notarial_and_document_related_inquiries',
    heading: 'Notarial and Document-Related Inquiries',
    summary:
      'Ask about notarial and other document-related requirements and how the office can help.',
  },
  {
    key: 'civil_and_other_legal_matters',
    heading: 'Civil and Other Legal Matters',
    summary:
      'Bring a civil or other legal matter to the office to see whether it can be handled here.',
  },
] as const;

export type ApprovedServiceKey = (typeof APPROVED_SERVICES)[number]['key'];

/** Single canonical one-line address string. */
export const FIRM_ADDRESS_ONE_LINE = [
  FIRM_IDENTITY.address.line1,
  `Barangay ${FIRM_IDENTITY.address.barangay}`,
  FIRM_IDENTITY.address.city,
  FIRM_IDENTITY.address.country,
].join(', ');

/** Multi-line address suitable for print packets and letterheads. */
export const FIRM_ADDRESS_LINES = [
  FIRM_IDENTITY.address.line1,
  `Barangay ${FIRM_IDENTITY.address.barangay}`,
  `${FIRM_IDENTITY.address.city}, ${FIRM_IDENTITY.address.country}`,
] as const;

/**
 * `tel:` target. Per the approved record the mobile number is the direct
 * dialing target until the landline area-code format is confirmed on a device.
 */
export const CALL_OFFICE_TEL_HREF = `tel:${FIRM_IDENTITY.mobile.e164}`;

/** `tel:` link for the landline, using its raw digits. */
export const LANDLINE_TEL_HREF = `tel:${FIRM_IDENTITY.landline.raw}`;

/** `mailto:` link for the office email. */
export const EMAIL_MAILTO_HREF = `mailto:${FIRM_IDENTITY.email}`;

/**
 * Directions link resolving to the one canonical address. Must be re-tested on
 * a phone before launch (see docs/30 publication rules).
 */
export const DIRECTIONS_HREF = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
  FIRM_ADDRESS_ONE_LINE,
)}`;

/**
 * schema.org structured data for the office. Only approved, verified facts are
 * included — no ratings, credentials, founding dates or service claims beyond
 * the approved headings.
 */
export function buildFirmStructuredData(siteUrl?: string) {
  return {
    '@context': 'https://schema.org',
    '@type': 'LegalService',
    name: FIRM_IDENTITY.officialName,
    ...(siteUrl ? { url: siteUrl } : {}),
    telephone: FIRM_IDENTITY.mobile.e164,
    email: FIRM_IDENTITY.email,
    address: {
      '@type': 'PostalAddress',
      streetAddress: FIRM_IDENTITY.address.line1,
      addressLocality: FIRM_IDENTITY.address.city,
      addressRegion: FIRM_IDENTITY.address.barangay,
      addressCountry: 'PH',
    },
    areaServed: FIRM_IDENTITY.address.city,
    availableService: APPROVED_SERVICES.map((service) => ({
      '@type': 'Service',
      name: service.heading,
    })),
  } as const;
}
