# Android Camera and File Capture

## Status

Implemented on `feat/android-camera-file-capture` from merged navigation foundation `75f1364d69a825bfcbfbcbfff9e5a35275a0fe8b`.

This report does not claim physical-device camera evidence, merge, production deployment, store readiness, malware-scanner availability, or permission to use real client documents.

## Outcome

Give a secretary or authorized office user two clear phone-first ways to add a paper document:

1. open the rear camera on a supported phone and take a document photo;
2. choose an existing PDF, DOCX, JPG, PNG or TXT file.

Both paths feed the same existing Battle document-capture state machine.

## Security boundary

This slice does not create a second upload path. A camera photo or chosen file still passes through:

- matter selection and paper-folder confirmation;
- client-side SHA-256 duplicate checking;
- retry-safe capture-session identity;
- server-authorized signed private Storage upload;
- byte, checksum and matter-metadata verification;
- duplicate acknowledgement when applicable;
- document quarantine until the private malware scanner reports a verified clean result.

No camera file is uploaded merely because it was selected. The user must preview it, confirm the paper folder and explicitly submit the secure form.

## Delivered

- separate `Take document photo` input using `capture="environment"` and image-only MIME constraints;
- retained `Scanned file` input for existing supported file types;
- no HTML `required` conflict between the two mutually exclusive file inputs;
- automatic clearing of the unused input so stale selections cannot silently survive a source change;
- camera-specific ordinary-language title and progress copy;
- reset behavior clears camera and file inputs;
- preview remains mandatory before the existing submit action becomes available;
- authenticated Playwright coverage verifies the camera attributes, image preview, title generation and paper-folder confirmation gate.

## Privacy considerations

Battle does not request broad photo-library or camera permissions in this slice. The browser/WebView delegates capture or selection to Android through the file-input contract.

A captured image may contain device-generated metadata. This slice preserves the selected original because silently re-encoding or altering a legal-document image can affect orientation, quality and evidentiary integrity. Metadata retention and any future sanitization policy require a separate legal/privacy decision with original-preservation rules.

## Validation required

- exact-head lint, unit tests, production build and strict typecheck;
- scanner image build;
- Supabase migration and RLS tests;
- authenticated Playwright, including the new camera-capture surface test;
- exact-head Android APK assembly, integrity and debug-signature verification;
- independent review with no unresolved security/privacy findings;
- physical Android test confirming rear-camera launch, cancel/retry behavior, image preview and successful synthetic quarantine upload.

## Rollback

Revert this slice. The server actions, database, RLS policies, private Storage and document quarantine pipeline are unchanged.
