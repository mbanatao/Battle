# Battle / BatallaOS — GitHub Copilot Instructions

## Repository

- Repository: `mbanatao/Battle`
- Product: BatallaOS
- Organization: Batalla & Associates, Law & Business Offices

BatallaOS is a secure, paper-first operating system for a traditional Philippine law office. It includes the public website, inquiries, intake, conflict checks, consultations, lawyer decisions, secretary and associate workflows, matters, tasks, calls, physical folders, private documents, printing, audit history, and controlled client access.

It is not a generic CRM, chatbot, dashboard template, or automated legal-advice system.

## Copilot’s role

Copilot is the local implementation assistant—not the product manager or final reviewer.

Use Copilot for:

- focused code completion;
- small TypeScript and React changes;
- repetitive implementation;
- tests;
- refactoring inside an already-approved task;
- resolving lint, type, and test errors;
- following existing repository patterns.

Do not independently redesign the product, change the roadmap, broaden the task, or compete with another AI agent working on the same branch.

ChatGPT coordinates the program and reviews work. Claude may own substantial vertical implementation. Gemini may review visual design and usability. Only one implementation agent should own a branch at a time.

## Read before changing

For substantial changes, inspect the relevant code, tests, migrations, and these documents:

1. `docs/MASTER_INDEX.md`
2. `docs/PROJECT_STATE.md`
3. `docs/31_PERSONALIZED_PAPER_FIRST_MASTER_PLAN.md`
4. `docs/28_OLD_SCHOOL_USER_EXPERIENCE_CONTRACT.md`
5. `docs/29_PAPER_FIRST_ADOPTION_PLAN.md`
6. `docs/15_IMPLEMENTATION_ROADMAP.md`
7. `docs/16_DEFINITION_OF_DONE.md`
8. `docs/CAPABILITY_REGISTER.md`
9. `docs/BUILD_MANIFEST.json`

Current code, tests, migrations, CI evidence, and verified runtime behavior outrank stale documentation. Do not silently resolve contradictions; identify them.

## Scope discipline

- Work only within the assigned issue, task contract, branch, or PR.
- Prefer one coherent end-to-end vertical per branch.
- Avoid unrelated cleanup, dependency changes, renaming, formatting, or architectural rewrites.
- Reuse existing patterns and shared components.
- Do not create duplicate utilities when an equivalent implementation already exists.
- Do not modify generated files unless the repository workflow requires it.
- Do not edit migrations that have already shipped; create a new ordered migration.
- Do not push directly to `main` unless explicitly instructed.
- Keep substantial work in a focused branch and draft PR.

Before coding, understand:

- the primary user;
- current behavior;
- target behavior;
- what is in scope;
- what is explicitly out of scope;
- authorization requirements;
- audit requirements;
- required tests;
- print or paper behavior;
- deployment and rollback implications.

## Existing technology

Continue using the established stack:

- Next.js
- React
- TypeScript
- Supabase Auth
- PostgreSQL
- Row Level Security
- private Supabase Storage
- Vercel
- GitHub Actions
- Vitest
- Playwright
- pgTAP / Supabase database tests
- private ClamAV scanning

Do not introduce Firebase, Firestore, Genkit, public legal-document buckets, browser-exposed privileged secrets, fake-live integrations, generic AI legal advice, or build-error suppression.

## Security and privacy

Never add real client information, confidential legal data, real documents, passwords, access tokens, API keys, webhook secrets, private URLs, recovery codes, or production credentials to:

- source code;
- tests;
- fixtures;
- seed data;
- comments;
- documentation;
- screenshots;
- logs;
- prompts.

Use clearly synthetic data.

Never invent public biographies, credentials, awards, testimonials, staff titles, case outcomes, or factual claims.

Presentation names, portraits, profile labels, and workspace settings must never determine authorization.

All sensitive workflows must be:

- authenticated;
- server-controlled;
- firm-scoped;
- role- or matter-authorized;
- RLS-protected where applicable;
- auditable;
- negatively tested.

## Supabase and PostgreSQL

For database changes:

- use ordered, versioned migrations;
- enforce firm and matter isolation;
- verify permanent authenticated identity where required;
- validate role or matter membership server-side;
- preserve attribution and append-only history where required;
- prevent cross-firm reads and writes;
- avoid unrestricted direct browser mutations;
- use controlled server actions or RPCs for important state transitions;
- apply idempotency for retryable submissions;
- apply optimistic concurrency when stale updates could overwrite work.

For `SECURITY DEFINER` functions:

- set an explicit safe `search_path`;
- verify caller identity and scope inside the function;
- revoke unnecessary execution from `public`, `anon`, or other roles;
- grant only the minimum required privilege;
- add pgTAP/RLS tests for authorization boundaries.

Test applicable denial paths:

- anonymous;
- unauthenticated;
- temporary or anonymous identity;
- suspended user;
- non-member;
- wrong role;
- wrong firm;
- wrong matter;
- unauthorized service role or direct access.

## Document handling

Treat every upload as private and potentially malicious.

Preserve:

- private storage;
- extension allowlisting;
- MIME validation;
- file-signature inspection;
- server-side size verification;
- SHA-256 checksums;
- quarantine;
- malware scanning gates;
- audited signed downloads.

Do not allow documents to be downloaded before required checksum and malware statuses are cleared.

Do not claim the scanner is operational merely because worker code or a container image exists. Operational status requires a persistent private deployment and successful clean-file and EICAR acceptance.

## User experience

### Managing lawyer

Prioritize:

- actual decision items;
- urgency and waiting time;
- clear recommendation authorship;
- separation of staff recommendations from final lawyer decisions;
- complete printable packets;
- paper-decision reconciliation.

Avoid decorative analytics that do not support immediate decisions.

### Associate

Support:

- My Recommendations;
- clear review and revision status;
- permission-scoped relationships and referrals;
- controlled institutional knowledge;
- Print My Packet.

### Secretary

Prefer:

- patient, single-purpose routines;
- minimal typing;
- large readable controls;
- review-before-save;
- safe drafts and recovery;
- controlled staff selectors;
- duplicate prevention;
- ordinary-language errors;
- a visible “I’m not sure — send this for checking” route;
- practical print output.

Do not expose database terminology, raw errors, internal IDs, or technical jargon.

### Public users

The public site must look like an established law office, not a software project.

- Lead with `Call the Office` and `Request Consultation`.
- Publish only approved facts and images.
- Prioritize mobile usability, accessibility, trust, and clarity.
- Never invent credentials, testimonials, results, or legal claims.

### Clients

Client access must be limited to the exact authorized matter.

Never expose:

- internal notes;
- internal tasks;
- conflict analysis;
- staff recommendations;
- evidence;
- physical-folder custody;
- unrelated matters;
- unshared documents;
- internal billing or operational information.

## Coding standards

- Use strict TypeScript.
- Prefer explicit types at trust boundaries.
- Avoid `any` unless unavoidable and documented.
- Validate external or user-controlled data.
- Preserve server/client component boundaries.
- Keep authorization on the server.
- Prefer small, testable functions.
- Reuse domain helpers.
- Use ordinary-language user messages.
- Do not expose raw database errors.
- Handle loading, empty, success, validation, permission, concurrency, and failure states.
- Maintain accessible labels, keyboard behavior, focus behavior, and mobile layouts.
- Preserve print styles where workflows require paper output.

## Testing requirements

Run the applicable checks:

```bash
npm run lint
npm run typecheck
npm run test:unit
npm run scanner:build
npm run build
npm run test:rls
npm run test:e2e
```

Add or update tests at the correct level:

Vitest for domain helpers, components, and error behavior;

pgTAP/RLS tests for database rules and access boundaries;

Playwright for complete user journeys on desktop and mobile.


Never delete, skip, weaken, or rewrite a legitimate test only to make CI green.

When a test fails:

1. identify the first meaningful root error;


2. separate the root cause from downstream timeouts;


3. fix the smallest complete cause;


4. rerun the focused test;


5. run the full applicable suite.



Do not treat a local pass as CI verification or production verification.

Pull requests

A substantial PR should document:

objective and user outcome;

exact scope;

important files changed;

security and authorization impact;

migration and data impact;

audit behavior;

tests added or changed;

local results;

CI status;

deployment status;

production-verification status;

limitations;

follow-up work;

rollback considerations.


Keep the PR draft while required checks are failing or incomplete.

Completion language

Use precise status language:

planned;

designed;

partially implemented;

implemented locally;

locally tested;

CI-tested;

preview deployed;

production deployed;

production verified with synthetic data;

operationally accepted;

observed with intended users;

externally blocked;

complete under the repository Definition of Done.


A page, migration, button, passing unit test, green build, or production deployment alone does not make a feature complete.

Delivery order

Follow the current authoritative roadmap, generally:

1. honest public presentation;


2. deep role personalization;


3. observed paper-first office pilot;


4. scanner and operational readiness;


5. real-client security, backup, monitoring, recovery, and continuity;


6. later module expansion.



Do not prioritize broad billing, accounting, generic AI, reputation management, marketing analytics, decorative dashboards, or broad integrations before the paper-first pilot and real-client-readiness gates unless the authoritative roadmap changes.

Final rule

Protect BatallaOS’s security, factual honesty, data integrity, paper-first usability, and maintainability. When uncertain, stop broadening the implementation and surface the uncertainty for review.

### Optional second file

For GitHub Copilot Coding Agent and other coding agents, you can also place a shorter repository-wide copy in:

```text
AGENTS.md
```

But avoid maintaining two different rule sets. Make AGENTS.md point to the Copilot file:

# Battle Agent Instructions

All coding agents must follow:

- `.github/copilot-instructions.md`
- `docs/MASTER_INDEX.md`
- `docs/PROJECT_STATE.md`
- `docs/16_DEFINITION_OF_DONE.md`

When these sources conflict, inspect the live repository and report the conflict instead of guessing.
