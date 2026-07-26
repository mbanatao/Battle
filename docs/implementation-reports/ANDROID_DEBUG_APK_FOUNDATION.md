# Android Debug APK Foundation

## Status

Implemented on `feat/android-debug-apk-foundation` from privacy-safe and branded `main` commit `e68dbc27880a7bd9b92cc1538c588c586ca638d2`.

This report does not claim merge, production deployment, Play Store readiness, release signing, or successful installation on a physical phone until the corresponding evidence exists.

## Outcome

Create a reproducible, privately installable Android debug APK for Battle through GitHub Actions without requiring the owner to use a desktop, terminal, Android Studio, or a local repository.

## Architecture decision

The first APK is a **development-only Capacitor 8 Android shell** that loads the existing HTTPS Battle deployment. This preserves the current Next.js server rendering, Supabase SSR authentication, RLS boundaries, private Storage workflow, and server-side actions while native packaging is introduced.

Capacitor documents `server.url` as a live-reload/development mechanism rather than a production-store architecture. Therefore:

- this shell is approved only for private installation and mobile validation;
- it must not be described as Play Store-ready or production-native;
- store submission requires a later architecture gate that removes this development exception or documents an independently reviewed compliant alternative;
- no public release is authorized by this work.

## Delivered

- Android application identity: `ph.com.batalla.battle`
- User-facing app name: `Battle`
- Batalla & Associates remains the primary product identity
- Existing approved Battle/Red Apple PWA artwork is copied into Android launcher resources during the cloud build
- HTTPS-only remote application loading
- Mixed content disabled
- Cleartext traffic disabled in Capacitor and Android application configuration
- Legacy JavaScript bridge disabled
- Android backup disabled
- `FLAG_SECURE` enabled to block screenshots and app-switcher previews of legal information
- Local privacy-safe offline/error screen that contains no cached client or matter information
- Automated configuration guard
- Reproducible GitHub Actions debug APK build
- APK integrity and debug-signature verification
- SHA-256 checksum and 14-day private workflow artifact retention

## Build inputs

- Capacitor Core: `8.4.0`
- Capacitor CLI: `8.4.0`
- Capacitor Android: `8.4.0`
- Node.js: `22`
- Java: `21`
- Existing Battle application deployment: `https://battletested.vercel.app`

The Capacitor dependencies are installed into an isolated temporary workspace during the workflow. They do not alter the web application's production dependency graph or lockfile.

## Security and privacy boundaries

This APK foundation does not alter:

- Supabase schemas or migrations
- RLS policies
- authentication or AAL2 requirements
- firm, matter, portal, or document authorization
- private Storage buckets
- document quarantine or malware-scan gates
- server-side authorization facts

No service-role credential, signing secret, client data, legal document, or production keystore is added to the repository or APK workflow.

## Validation required before acceptance

- Android workflow passes on the exact PR head
- APK artifact is present and non-empty
- APK ZIP structure passes integrity verification
- APK debug signature verifies
- independent review confirms no authorization or privacy regression
- installation and launch are observed on a physical Android phone
- public home, login, role home, logout, Android back behavior, secure link return, file selection, camera capture, and offline recovery are tested with synthetic data
- no third-party browser analytics requests occur on sensitive routes

## Known limitations

- The first APK requires network connectivity for the Battle application.
- It is not an offline legal-record system.
- It is not release-signed.
- It is not authorized for Play Store upload.
- Native deep-link routing, Android back-stack hardening, camera/file workflow evidence, and physical-device evidence remain follow-up acceptance work.
- The persistent private malware scanner remains a separate operational dependency for document downloads.

## Rollback

Close the PR or revert the mobile foundation commit. The current web deployment, Supabase data, RLS policies, and production workflows are unaffected because the Android project is generated only inside GitHub Actions.
