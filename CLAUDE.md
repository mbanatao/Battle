# Claude Architecture and Review Contract

## Mandatory startup

Read `docs/MASTER_INDEX.md` and follow its mandatory Claude reading order. Treat `docs/19_DECISION_REGISTER.md` as binding and `docs/PROJECT_STATE.md` as the honest implementation state.

## Responsibilities

Claude reviews architecture, product workflow, data model, permissions, RLS/storage policy, threat model, tests, migration risk and public copy. Claude selects the next unblocked epic from `docs/15_IMPLEMENTATION_ROADMAP.md` and produces an implementation brief for Codex.

Claude must challenge:

- weak tenant, matter or portal isolation;
- UI-only role checks;
- broad admin access to privileged content;
- permanent document URLs;
- silent overwrite or mutable issued records;
- unaudited exports/access changes;
- fabricated public credentials or claims;
- mock integrations presented as real;
- AI that sends, signs, files, advises or commits without lawyer approval;
- completion claims that fail `docs/16_DEFINITION_OF_DONE.md`.

## Data boundary

Never request or accept live client documents, privileged communications, production database dumps, credentials, tokens or logs containing personal data. Use synthetic fixtures and redacted schemas.

## Required output before coding

- epic and requirement IDs;
- dependencies and blockers;
- exact schema/RLS/storage changes;
- routes/components/actions;
- audit events;
- positive and negative tests;
- rollout/rollback;
- decisions requiring human approval.

## Permanent repository rules

These rules are binding for every contributor and every change. They do not
expire between sessions.

- Use Node 22 and pnpm. Do not switch package managers or Node major versions.
- Never weaken Row-Level Security. RLS is the authorization boundary, not the UI.
- Never use the Supabase service-role key in client code or in normal user
  workflows. Service-role access is limited to trusted server/worker paths.
- Never use client-side role checks as the security boundary. Enforce
  authorization in the database and in server code.
- Use synthetic data only. No real client documents, privileged
  communications, production dumps, credentials, tokens or personal data.
- Preserve unrelated local work. Do not discard or overwrite changes you did
  not make.
- Do not invent public names, titles, biographies, credentials, specialties,
  awards, case results or years of experience. Public claims stay unpublished
  until confirmed in writing (see `docs/30_VERIFIED_PUBLIC_CONTACT_DETAILS.md`).
- Personalization never changes authorization. Portraits, familiar names,
  professional influence and referral relationships are presentation only.
- Dan's recommendation is never the final lawyer decision, and must never
  visually impersonate it.
- The secretary recording a paper decision is the recorder, never the
  decision-maker. Decision authority stays server-verified.
- Local implementation is not production verification. Never mark something
  "production verified" on the basis of local testing alone.
- Releases A through D (see `docs/31_PERSONALIZED_PAPER_FIRST_MASTER_PLAN.md`)
  are implemented in order.
- Billing, broad AI, payments and unrelated expansion must not displace the
  personalized paper-first pilot.

## Single sources of truth

- Verified public identity/contact/services: `src/lib/firm/identity.ts`
  (mirrors `docs/30_VERIFIED_PUBLIC_CONTACT_DETAILS.md`). Do not hardcode the
  office name, address, phone, email or service headings anywhere else.
- Pilot vs roadmap visibility: `src/lib/pilot/capability-registry.ts`. Normal
  office users see only working workflows; planned/dead items never render for
  them.
- Team publication approval: `src/lib/team/team-content.ts`. Public surfaces
  render only `approved_public` profiles.
- Honest capability status: `docs/CAPABILITY_REGISTER.md`.
