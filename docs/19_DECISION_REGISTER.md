# Decision Register

## Approved decisions

| ID | Decision | Status |
|---|---|---|
| DEC-001 | Product is BatallaOS: the public site plus private operating system for **Batalla & Associates, Law & Business Offices**. | Approved |
| DEC-002 | Stack is Next.js, Supabase, Vercel and GitHub. | Approved |
| DEC-003 | Claude reviews architecture/security/workflows; Codex implements controlled tasks. | Approved |
| DEC-004 | Firebase, Firestore, Genkit, eMango and unrelated BarangayOS modules are prohibited. | Approved |
| DEC-005 | Initial use is one firm, but schema and RLS remain multi-tenant safe. | Approved |
| DEC-006 | Primary timezone is Asia/Manila and primary currency is PHP. | Approved |
| DEC-007 | Legal records are archived/superseded; hard deletion is exceptional and policy-controlled. | Approved |
| DEC-008 | Document storage is private; access uses short-lived signed URLs. | Approved |
| DEC-009 | Matter-level access is required; firm membership alone is insufficient for confidential matter data. | Approved |
| DEC-010 | Highly restricted matters require explicit allowlist access. | Approved |
| DEC-011 | Public professional claims remain draft until written verification. | Approved |
| DEC-012 | AI is disabled for live client content until the AI release gate. | Approved |
| DEC-013 | Manual payment reconciliation is the first payment workflow; no provider is assumed. | Approved |
| DEC-014 | Billing uses immutable issued invoices and append-only ledgers. | Approved |
| DEC-015 | Client portal receives explicit object shares, never an internal-workspace mirror. | Approved |
| DEC-016 | No feature is complete without UI, server operation, validation, RLS, audit, errors and tests. | Approved |
| DEC-017 | Branding direction is deep charcoal/black/gold/ivory, premium legal authority, no cheap stock imagery or fake credentials. | Approved |
| DEC-018 | Paper-first role workflows, complete printable packets and physical/digital folder reconciliation are release gates, not optional later enhancements. | Approved |
| DEC-019 | Internal research packages may inform workflow and content verification but must not be published or committed as public content; only separately approved facts enter the verified-content register. | Approved |
| DEC-020 | Dan Tejada is treated internally as a trusted senior associate with a personalized paper-first **Dan's Desk**, visible authorship of recommendations and respectful senior presentation; personalization never expands legal authority or confidential access beyond approved permissions. | Approved |
| DEC-021 | Canonical office contact details are: 1371 Capt. Apolinario Street, Barangay Bangkal, Makati City; landline 8186 0356; mobile 0968 184 1001; email lawbatalla@gmail.com. These replace conflicting historical contact references for BatallaOS publication and configuration. | Approved |
| DEC-022 | The official public office name is **Batalla & Associates, Law & Business Offices**. This title-cased form is the canonical public display and replaces shortened or historical office-name variants. | Approved |
| DEC-023 | The approved public service list is exactly: **Legal Consultation**; **Document Review and Preparation**; **Notarial and Document-Related Inquiries**; and **Civil and Other Legal Matters**. Broader or more specific practice-area claims and service descriptions require separate approval. | Approved |
| DEC-024 | Dan Tejada is not the secretary or clerical-support persona. He is a highly trusted and influential associate with a substantial professional and referral network. BatallaOS shall recognize this through an associate-centered Dan's Desk, attributed recommendations and permission-scoped relationship/referral work; influence and network membership never expand authorization or become public claims without separate approval. The secretary remains a separate older, non-technology-oriented user with a guided Quick Desk. | Approved |

## Needs firm approval before implementation or public launch

| ID | Decision needed | Default until approved |
|---|---|---|
| OPEN-001 | Exact public attorney name styling, title and credentials including IBP/PTR/MCLE details. | Do not publish. |
| OPEN-003 | Broader or more specific practice areas and descriptions beyond the four public service headings approved in DEC-023. | Publish only the exact four approved headings; hide broader or more specific claims. |
| OPEN-004 | Approved fee language and consultation charging policy. | Do not publish fee claims. |
| OPEN-005 | Testimonials and case-result policy. | Do not publish. |
| OPEN-006 | Final privacy notice, terms, disclaimer, intake consent and conflict language. | Use clearly labeled review drafts only. |
| OPEN-007 | Staff roles and exact internal approval thresholds. | Use documented role defaults; no sensitive delegation. |
| OPEN-008 | Matter numbering format. | Use configurable sequence; no production numbers until set. |
| OPEN-009 | Retention schedule and legal-hold authority. | No automated permanent destruction. |
| OPEN-010 | External calendar provider. | Build provider abstraction only. |
| OPEN-011 | Email provider and mailbox capture method. | No production send/capture integration. |
| OPEN-012 | E-signature provider. | Do not implement provider-specific flow. |
| OPEN-013 | Payment provider. | Authorized manual reconciliation only. |
| OPEN-014 | Client portal MFA and identity-verification level. | Strong invitation and session controls; decide before live portal. |
| OPEN-015 | AI model/vendor and approved use cases. | Development agents only; no live client content. |
| OPEN-016 | Backup retention and recovery objectives. | Provider defaults are not accepted as final policy. |
| OPEN-017 | Whether firm admins may access matter contents by default. | Metadata only; explicit matter access. |
| OPEN-019 | Physical-folder label format, cabinet/location codes, approved printer/scanner equipment and daily movement responsibility. | Keep configurable placeholders and use synthetic pilot records only. |
| OPEN-020 | Named role representatives and acceptance schedule for Atty. Batalla, Dan and secretary usability sign-off. | No internal cutover until observed synthetic-data pilot and paper/digital reconciliation sign-off. |
| OPEN-021 | Exact internal and public styling of Devey Dan V. Tejada's name and title, including whether the displayed title is Associate, Senior Associate or Trusted Senior Associate. | Internally use “Dan Tejada — Trusted Senior Associate” for prototypes; do not publish the title until the firm confirms it in writing. |
| OPEN-022 | Final landline publication formatting, including whether to display the Metro Manila area code `(02)` and international form. | Display `8186 0356` as owner-provided until confirmed by a real phone test. |
| OPEN-023 | Whether the intake lifecycle should expand to the full state machine documented in `23_STATE_MACHINES_AND_NUMBERING.md` (adds `triage`, `awaiting_information`, `ready_for_conflict_check`, `conditional`, `conflicted`, `deferred`, `engagement_pending`, `approved`, `declined`/`closed`). The implemented `intake_status` enum is a working subset (`pending`, `conflict_review`, `cleared`, `rejected`, `consultation_scheduled`, `converted`). | Enforce the implemented subset as an authoritative transition guard (migration `202607210020`); do not add the documented-but-unimplemented states until the firm confirms they are needed, since each adds workflow, screens and approval steps. |

## Decision process

- Claude identifies policy gaps and proposes options with security/operational consequences.
- Human owner or authorized firm representative approves.
- Record decision, date, approver and affected documents.
- Codex implements only after status is Approved.
