# Phase 1A Structured Intake

## Scope

This bounded Phase 1A slice implements `INT-001`, `INT-002` and `INT-008`, plus the inquiry-to-intake conversion portion of WF-01 steps 3–5. It converts one immutable public inquiry into one structured internal intake without creating a matter number or making a conflict, engagement or representation decision.

It does not complete EPIC-011, Phase 1A or BatallaOS. Duplicate/existing-contact linking, structured deadlines, formal relationship/referral attribution, intake transition actions, conflict checking, Dan's separately attributed recommendation, lawyer decision, consultation gates and printable packets remain separate work.

## Implemented behavior

- The protected inquiry queue links the public reference and subject to a detail screen showing the original identity, contact, message and consent record without edit controls.
- A three-step form captures internal summary, jurisdiction, urgency, additional people/organizations, aliases, optional contact details, proposed roles, potential adversity, bounded relationship notes and missing-information items.
- Conversion creates a random internal reference in the form `INT-` plus 16 hexadecimal characters. It remains linked to the `INQ-` public reference but is neither that value nor a matter number.
- The server derives firm, actor and owner from the authenticated active membership. No form field, workspace profile, title, professional influence, referral ownership or personal relationship can supply or expand authorization.
- One database transaction creates the prospective-client contact, intake, prospect party, additional contacts/aliases/parties, immutable idempotency record, inquiry assignment and request-correlated `intake.created` audit event.
- Conversion serializes on the inquiry. A replay returns the existing intake; an idempotency key bound to another inquiry is rejected; invalid party input rolls back every earlier insert.
- The intake list paginates at 50 records. Intake detail shows the prospect, public reference, consent version, owner, urgency, summary, additional parties, aliases/contact details, missing information and guarded next step.
- The UI repeatedly states that structured intake is not conflict clearance, engagement approval, legal advice or an attorney-client relationship.

## Data and security impact

Migration `20260720110542_phase1a_structured_intake.sql` adds `intake_status` and `intake_urgency`, plus `intakes`, `intake_parties` and `intake_conversions`. Same-firm composite foreign keys prevent cross-tenant linkage. Intake identity fields are immutable, row version and allowed status transitions are database-controlled, and the owner-validation trigger requires active same-firm intake staff.

Authenticated intake-team roles may select the new records through RLS. They have no direct insert grant on any intake table; creation is available only through the controlled `create_intake_from_inquiry` RPC, which independently checks `auth.uid()`, active firm membership, inquiry state and bounded input. The function uses an empty `search_path` and fully qualified relations. No real prospect fixture, private personal information, credential or original research dossier is included.

Dan remains modeled as an associate, not secretary. The secretary's Quick Desk links to the guided inquiry workflow, while Dan's primary workspace remains case/review/recommendation/relationship focused. Database roles and RLS—not either personalized presentation—control access.

## Verification

Local fast gates after implementation:

- `npm run lint` — passed.
- `npm run typecheck` — passed.
- `npm run test:unit` — 9 files and 34 tests passed.
- `npm run build` — passed after loading the same workspace-only memory-telemetry shim required by the container's Node runtime; repository build source and scripts were not changed.

The pgtap suite plans 47 assertions and covers RPC grants, direct-insert denial, public/internal reference separation, same-inquiry replay, cross-inquiry idempotency-key rejection, prospect/party/organization/alias capture, owner derivation, missing information, request-correlated audit, transactional rollback and cross-firm isolation. It cannot run locally because this workspace has no Docker. GitHub CI supplied that missing database gate: all 47 assertions passed, together with lint/unit/build/types, the public Playwright smoke test and the Vercel preview. The protected authenticated intake journey still needs browser/observed-usability evidence; the existing Playwright suite covers only the public smoke path.

## Rollout and rollback

Apply the migration before deploying the new protected routes. In staging, use synthetic records to verify one first-time conversion, replay of the same submission, rejection of a cross-inquiry key, visibility only to allowed same-firm staff and complete rollback of invalid party input.

Before live use, rollback may deploy the prior application and remove the new types/tables/function in a reviewed reverse migration. After any live conversion, preserve the public/internal linkage and audit history; disable conversion or deploy a forward fix instead of dropping intake data. The application remains operationally safe when the new routes are hidden because public inquiries stay intact.

## Remaining gates and risks

- A protected authenticated browser journey and observed secretary usability session remain required before claiming the staff workflow complete.
- Duplicate detection and safe linking to an existing contact are not implemented; conversion currently creates new contact records.
- Formal contact relationships, referral channel/provenance and Dan referral follow-up remain unimplemented.
- Intake transition actions, conflict search/decision, engagement and matter-numbering gates remain unimplemented.
- No printable intake packet, one-page secretary guide, observed old-school-user session or paper/digital reconciliation evidence exists yet.
- Final legal/privacy copy remains blocked by the existing approval gate; this slice does not broaden public services or professional claims.
