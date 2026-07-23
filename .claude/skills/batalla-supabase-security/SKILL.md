---
name: batalla-supabase-security
description: Supabase/Postgres security rules for BatallaOS — RLS as the authorization boundary, no service-role in user paths, controlled RPCs, audit and firm/matter isolation. Use when writing migrations, RLS policies, server actions or any data mutation.
---

# BatallaOS Supabase security

RLS is the authorization boundary. UI and client-side role checks are never the
boundary.

## Read first

- `docs/08_SECURITY_PRIVACY_COMPLIANCE.md`
- `docs/05_DATA_MODEL_BLUEPRINT.md`
- `docs/04_ROLE_PERMISSION_MATRIX.md`
- Existing migrations in `supabase/migrations/` and tests in `supabase/tests/`.

## Rules

- Never weaken RLS. Every table with firm data has firm-scoped policies plus,
  where relevant, matter-scoped access via `has_matter_access`.
- Never use the service-role key in client code or normal user workflows.
  Service-role is limited to trusted worker paths (e.g. the scanner).
- Mutations run as the authenticated user: resolve the user, resolve active
  firm membership, then act. Prefer controlled `security definer` RPCs for
  state transitions and lifecycle enforcement.
- Enforce state machines and immutability in the database (append-only ledgers,
  terminal-decision guards), not only in code.
- Every privileged action writes a named, metadata-minimized audit event.
- Add positive AND negative tests (cross-firm denial, wrong-role denial,
  guessed-ID denial) in `supabase/tests/*.test.sql`. Do not weaken a security
  test to make a suite pass.
- Local pass is not production verification.
