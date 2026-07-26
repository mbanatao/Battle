# Android Navigation and Deep-Link Slice

## Status

Implemented on `feat/android-navigation-deep-links` from merged APK foundation commit `28c22dee992c74202f68e62a4356a8090fe5a560`.

This report does not claim merge, physical-device acceptance, Play Store readiness, Digital Asset Links verification, or public release.

## Outcome

Harden the private Battle Android APK so navigation remains inside the trusted law-office origin, external destinations leave the legal workspace, protected-route back behavior avoids stale WebView history, and approved app links can enter the application safely.

## Delivered behavior

- trusted in-app origin is limited to `https://battletested.vercel.app`
- same-origin HTTPS navigation remains inside the Battle WebView
- external `https`, `http`, `mailto`, `tel`, and `geo` destinations are handed to Android outside the legal workspace
- unsupported and unknown URI schemes fail closed
- fragments are stripped from inbound deep links
- paths beginning with `//` or containing backslashes are rejected
- HTTPS app-link entry is declared for `battletested.vercel.app`
- private-test custom link entry is declared as `battle://open/...`
- warm-start deep links are handled through `onNewIntent`
- cold-start deep links are normalized and loaded after the Capacitor bridge initializes
- protected child routes under `/dashboard/*` return to a fresh `/dashboard` request instead of WebView history
- protected child routes under `/portal/*` return to a fresh `/portal` request instead of WebView history
- back from `/dashboard` or `/portal` backgrounds the app rather than exposing older protected content
- back from `/login/mfa` or `/auth/callback` returns to a fresh `/login`
- public routes retain ordinary WebView history behavior
- screenshot/app-switcher protection remains enabled with `FLAG_SECURE`
- Android backup and cleartext traffic remain disabled

## Security boundaries

This slice does not weaken or replace server-side enforcement. Supabase Auth, AAL2, RLS, firm isolation, matter isolation, portal isolation, private Storage and document quarantine remain authoritative.

No deep link grants access. Every target is still re-evaluated by the deployed Battle application and its server-side authorization gates.

No auth code, session, client information, matter identifier or legal document is logged by native code.

## App-link limitation

The manifest declares Android App Links with `android:autoVerify="true"`, but verified-link ownership also requires a production `/.well-known/assetlinks.json` file containing the final release-signing certificate fingerprint. The debug certificate is intentionally not treated as the future production publisher certificate.

Until release signing and Digital Asset Links are configured, the HTTPS link may present Android's app chooser. The `battle://open/...` scheme exists only to support controlled private testing.

## Validation required

- Android project compiles with the custom `BridgeWebViewClient`
- exact-head APK assembly, integrity and signature checks pass
- manifest contains HTTPS and private-test intent filters
- trusted host, back-navigation and external-scheme guards are present in the compiled source
- existing lint, unit, production build, strict type, scanner image, RLS and authenticated Playwright checks pass
- physical Android testing verifies public navigation, external links, telephone/email links, cold/warm deep links, protected child-route back behavior, login/MFA return and app backgrounding

## Rollback

Revert this slice. The merged APK foundation remains available, and the production web application and Supabase data are unaffected.
