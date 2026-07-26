# Android Safe Area, Keyboard and Recovery

## Status

Implemented on `feat/android-safe-area-keyboard-recovery` from merged camera/file-capture commit `8a1075cdd77678cc5b296dd490665d5ec130c7f3`.

This report does not claim physical-device acceptance, merge, production deployment, Play Store readiness, release signing or permission to use real client information.

## Outcome

Keep Battle usable on Android phones with display cutouts, gesture-navigation insets and the software keyboard, while presenting privacy-safe loading and offline recovery states.

## Delivered

- `viewport-fit=cover` in the Next.js viewport metadata and local mobile shell pages;
- CSS safe-area variables for the top, right, bottom and left device insets;
- visual viewport height and keyboard-inset variables updated by a client controller;
- Android-only focused-field centering after the keyboard opens;
- `SOFT_INPUT_ADJUST_RESIZE` in `MainActivity`;
- generated Android manifest `windowSoftInputMode="adjustResize"` verification;
- safe scroll padding and field scroll margins above the keyboard and system bars;
- accessible in-app offline status that warns users not to enter or upload legal information;
- a privacy-safe local offline screen with a deliberate retry action;
- a global ordinary-language loading state;
- Playwright coverage for viewport metadata, viewport variables and online/offline status changes.

## Security and privacy

This slice does not alter authentication, AAL2, RLS, firm isolation, matter isolation, portal isolation, private Storage, document quarantine or malware-scan gates.

The offline states intentionally display no cached client, matter, document or account information. Battle remains a network-dependent secure workspace and does not become an offline legal-record system.

No third-party analytics, device identifiers, location, camera permission, microphone permission, broad storage permission or background service is added.

## Keyboard behavior

Android is configured to resize the activity when the software keyboard appears. The web layer also observes `visualViewport` and publishes measured height and inferred keyboard inset through CSS variables. On the Battle Android user agent, focused form controls are scrolled toward the visual center after the keyboard transition.

This dual approach avoids relying solely on legacy fixed viewport units or solely on JavaScript keyboard inference.

## Required evidence

- exact-head lint, unit tests, production build and strict typecheck;
- scanner image build;
- Supabase migrations and RLS tests;
- Playwright public and authenticated journeys, including the new mobile viewport recovery test;
- exact-head Android project generation, Java compilation, manifest verification, APK assembly, integrity and debug-signature verification;
- independent review with no unresolved security or privacy findings;
- Vercel preview health.

## Physical-device follow-up

A real Android phone must still confirm:

- top and bottom content are not hidden by a notch, status bar or gesture bar;
- login, MFA, scan title, notes and other text fields remain visible above the keyboard;
- camera/file capture remains usable after keyboard dismissal;
- offline transition displays the in-app warning without exposing stale protected information;
- cold-start offline mode shows the local fallback and retry action;
- rotation and background/foreground transitions preserve safe layout behavior.

## Rollback

Revert this slice. The previously merged APK, navigation, deep-link and camera/file-capture functionality remain available without these viewport and recovery enhancements.
