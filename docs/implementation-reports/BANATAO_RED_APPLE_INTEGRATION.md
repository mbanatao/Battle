# Banatao Red Apple Integration

## Status

Implemented and locally tested on branch `codex/banatao-red-apple-mark`.

This report does not claim merge, preview deployment, production deployment, or
production verification.

## Scope and authority

- Release A: clean and honest sales presentation
- EPIC-060: public content verification and launch
- DEC-017: premium black, gold, and ivory office direction
- DEC-027: established-law-office public presentation
- DEC-028: authentic branding workflow
- DEC-033: Banatao Systems Red Apple ownership mark

The Red Apple is subordinate to the Batalla & Associates identity. It is not
the office logo and does not resolve `OPEN-024`.

## Delivered surfaces

- Footer ownership statement: `Built by Banatao Systems`
- Stable `data-banatao-*` maker-mark metadata
- Browser favicon and Apple touch icon
- PWA icons, maskable icon, Microsoft tile, manifest, and theme metadata
- Battle-specific Open Graph and X/Twitter artwork with the Red Apple shown as
  the builder's mark
- Automated repository brand check
- GitHub Actions brand-presence guard
- Public-site browser assertion for the ownership mark

## Security, data, and authorization impact

- No schema or migration changes
- No Supabase, RLS, storage, authentication, or authorization changes
- No new external requests or user-data collection
- No real client data or credentials

## Local verification

- Banatao brand check: passed
- ESLint: passed
- Strict TypeScript: passed
- Unit/component tests: 25 files and 130 tests passed
- Private scanner TypeScript build: passed
- Next.js production build: passed
- Browser-rendered visual comparison: pending because the local Work Mode
  preview bridge could not open the checkout

## Rollout and rollback

Rollout is limited to a focused branch and pull request. Rollback removes the
maker-mark component, metadata entries, generated application assets, and the
brand-check workflow. No data rollback is required.
