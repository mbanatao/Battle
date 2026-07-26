# Android App-Like Experience Plan

This implementation report points to the approved product decision in `docs/mobile/AUTHENTICATED_ANDROID_APP_EXPERIENCE.md`.

## Current status

Documented only. No runtime behavior is claimed.

## Parent roadmap

- Issue #65 — Battle mobile app: Android-first foundation and store-ready roadmap

## Required implementation outcome

Replace the website-like authenticated mobile shell with a role-aware, native-feeling Android presentation while preserving the shared Battle backend, server authorization and ordinary browser experience.

## First delivery slice

- safe, non-authoritative Android app-context detection;
- authenticated app bar;
- role-aware bottom navigation;
- More surface for secondary routes, account security and logout;
- safe-area-aware content padding;
- exact-head web/mobile tests and physical Android evidence.

## Security boundary

The app-context signal controls presentation only. It must never grant a role, firm membership, matter access, licensing entitlement or sensitive action.
