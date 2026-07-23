---
name: batalla-public-content
description: Public content rules for BatallaOS — verified identity/contact/services only, single source of truth, no invented names/titles/bios/credentials/results, approval-gated team portraits. Use when editing any public page, metadata, structured data or team profile.
---

# BatallaOS public content

The public site presents a real established law office using only owner-approved
facts.

## Read first

- `docs/30_VERIFIED_PUBLIC_CONTACT_DETAILS.md` — the approved record.
- `src/lib/firm/identity.ts` — single source of truth (do not hardcode
  identity/contact/services anywhere else).
- `src/lib/team/team-content.ts` — publication approval pipeline.

## Rules

- Use the exact official name, one canonical address, landline, mobile, email
  and the exact four service headings. Never a historical name/address variant.
- Do not invent names, titles, biographies, credentials, specialties, awards,
  case results or years of experience.
- Lead with **Call the Office** and **Request Consultation**. Nav is
  Home / Services / About the Office / Meet the Team / Contact.
- `tel:` targets the mobile e164 until the landline area-code is device-tested;
  `mailto:` the office email; directions resolve to the canonical address.
- Public pages render only `approved_public` team profiles; missing approval →
  honest "being prepared" state, never a placeholder person.
- No software-project/developer language ("operations platform", "next slice",
  "coming soon") on public pages.
- Structured data contains approved facts only — no ratings, awards or
  unverified claims.
