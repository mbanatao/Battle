---
name: batalla-testing-evidence
description: Testing and evidence standard for BatallaOS — the local check sequence, required positive/negative security tests, and honest reporting (local pass is not production verification). Use before claiming any work complete or updating the capability register.
---

# BatallaOS testing & evidence

## Local check sequence

```
pnpm install --frozen-lockfile
pnpm lint
pnpm typecheck
pnpm test:unit
pnpm scanner:build
pnpm build
pnpm check:local
```

With Docker + local Supabase available:

```
pnpm supabase:start
pnpm test:db
pnpm test:rls
pnpm test:e2e
pnpm supabase:stop
```

## Required coverage when relevant

- Exact public contact info and exact approved services; no software-project
  homepage copy; pilot mode hides incomplete actions.
- Team approval gating; no unauthorized portrait/title publication; a portrait
  or title never grants access.
- Cross-firm denial, wrong-role denial, guessed-ID denial.
- Retry/idempotency; stale-edit/concurrency handling; input retained after
  errors.
- Scanner clean/EICAR/mismatch/retry/lease; downloads blocked unless the exact
  object + checksum have a verified-clean scan.
- Portal isolation; thick-packet output; no unauthorized info in printed
  packets.

## Evidence honesty

- Never weaken a security test to make the suite pass.
- Report exact commands and results.
- **Local pass is not production verification.** Use the
  `docs/CAPABILITY_REGISTER.md` status vocabulary and never mark "Production
  verified" without real external evidence.
