# Batalla Law Office OS — Master Index

This directory is the binding construction manual for the Batalla & Associates Law Office OS. Claude, Codex, and human contributors must treat it as the product and engineering source of truth.

## Authority order

When sources disagree, use this order:

1. Written decisions in `19_DECISION_REGISTER.md` marked **Approved**, including the canonical contact record in `30_VERIFIED_PUBLIC_CONTACT_DETAILS.md`.
2. Security and privacy controls in `08_SECURITY_PRIVACY_COMPLIANCE.md`.
3. Product behavior in `03_WORKFLOWS.md`, `04_ROLE_PERMISSION_MATRIX.md`, `07_SCREEN_SPECIFICATIONS.md`, `28_OLD_SCHOOL_USER_EXPERIENCE_CONTRACT.md`, `29_PAPER_FIRST_ADOPTION_PLAN.md` and `31_PERSONALIZED_PAPER_FIRST_MASTER_PLAN.md`.
4. Data contracts in `05_DATA_MODEL_BLUEPRINT.md` and `06_SERVER_ACTIONS_API_CONTRACTS.md`.
5. Delivery order in `15_IMPLEMENTATION_ROADMAP.md`, `29_PAPER_FIRST_ADOPTION_PLAN.md`, `31_PERSONALIZED_PAPER_FIRST_MASTER_PLAN.md` and `BUILD_MANIFEST.json`.
6. System intent and executive experience in `BATALLA_OS_MASTER_ARCHITECTURE.md` and `27_BATALLA_OS_MASTER_ARCHITECTURE.md`.
7. Existing application code and migrations.
8. Older summaries in `PRODUCT_SCOPE.md`, `ARCHITECTURE.md`, and `SECURITY.md`.

Existing code is not allowed to override a documented security or user-experience requirement. If the code contradicts this manual, open an issue and fix the code.

## Mandatory reading order for Claude

Before proposing work, Claude must read:

1. `PROJECT_STATE.md`
2. `00_MASTER_BUILD_BLUEPRINT.md`
3. `BATALLA_OS_MASTER_ARCHITECTURE.md`
4. `27_BATALLA_OS_MASTER_ARCHITECTURE.md`
5. `28_OLD_SCHOOL_USER_EXPERIENCE_CONTRACT.md`
6. `29_PAPER_FIRST_ADOPTION_PLAN.md`
7. `31_PERSONALIZED_PAPER_FIRST_MASTER_PLAN.md`
8. `19_DECISION_REGISTER.md`
9. `30_VERIFIED_PUBLIC_CONTACT_DETAILS.md` for public contact, directions or firm-configuration work
10. `04_ROLE_PERMISSION_MATRIX.md`
11. `03_WORKFLOWS.md`
12. `05_DATA_MODEL_BLUEPRINT.md`
13. `08_SECURITY_PRIVACY_COMPLIANCE.md`
14. `15_IMPLEMENTATION_ROADMAP.md`
15. `16_DEFINITION_OF_DONE.md`
16. `20_AGENT_OPERATING_SYSTEM.md`
17. `22_EPIC_ACCEPTANCE_CRITERIA.md`
18. `23_STATE_MACHINES_AND_NUMBERING.md`
19. `implementation-reports/BATALLA_OS_PROGRAM_STATUS.md`
20. `implementation-reports/PHASE_1A_EXECUTION_CONTRACT.md`

Claude then audits the repository against `21_TRACEABILITY_MATRIX.md` and recommends the next **unblocked** epic only.

## Mandatory reading order for Codex

Before editing, Codex must read:

1. `AGENTS.md`
2. The assigned epic in `15_IMPLEMENTATION_ROADMAP.md`
3. `BATALLA_OS_MASTER_ARCHITECTURE.md`
4. `27_BATALLA_OS_MASTER_ARCHITECTURE.md`
5. `28_OLD_SCHOOL_USER_EXPERIENCE_CONTRACT.md`
6. `29_PAPER_FIRST_ADOPTION_PLAN.md` for every staff-facing workflow, print, scan or physical-folder change
7. `31_PERSONALIZED_PAPER_FIRST_MASTER_PLAN.md` for public-site, role-personalization, team-photography, pilot-mode, print-center, secretary-safety or matter-cover-sheet work
8. `30_VERIFIED_PUBLIC_CONTACT_DETAILS.md` for public contact, directions or firm-configuration work
9. `implementation-reports/BATALLA_OS_PROGRAM_STATUS.md`
10. `implementation-reports/PHASE_1A_EXECUTION_CONTRACT.md` when working on intake, conflict review, consultation, Dan's Desk or the Executive Command Center
11. The relevant workflow, screen, data, permission, security, and test sections
12. `16_DEFINITION_OF_DONE.md`
13. The current Supabase migrations

Codex must not invent missing policy. It must record unresolved questions in `19_DECISION_REGISTER.md` as **Needs Approval** and implement only approved defaults.

For Dan's Desk, Codex must preserve visible authorship and respectful influential-associate presentation, support permission-scoped professional relationship/referral work and prove that personalization, influence and network membership do not alter contact, matter or approval permissions. Dan must never be collapsed into the separate secretary persona or Quick Desk.

For team photography and staff profiles, Codex must distinguish approved internal presentation from approved public publication. A portrait or familiar name never replaces authentication, authorization or verified public-title approval.

## Documents

| File | Purpose |
|---|---|
| `PROJECT_STATE.md` | Honest implemented-versus-target status |
| `00_MASTER_BUILD_BLUEPRINT.md` | Mission, boundaries, modules, personas, operating defaults |
| `01_PRODUCT_REQUIREMENTS.md` | Functional and non-functional requirements with IDs |
| `02_INFORMATION_ARCHITECTURE.md` | Navigation, route families, global search, object hierarchy |
| `03_WORKFLOWS.md` | End-to-end legal-office workflows and state transitions |
| `04_ROLE_PERMISSION_MATRIX.md` | Role and matter-level authorization rules, including separation of personalization from authority |
| `05_DATA_MODEL_BLUEPRINT.md` | Target PostgreSQL schema and ownership rules |
| `06_SERVER_ACTIONS_API_CONTRACTS.md` | Mutation/query contracts, validation, errors, audit behavior |
| `07_SCREEN_SPECIFICATIONS.md` | Page-by-page requirements, including Atty. Batalla, Dan's Desk and secretary Quick Desk |
| `08_SECURITY_PRIVACY_COMPLIANCE.md` | Threat model, privacy, data handling, incident and access controls |
| `09_DOCUMENT_EVIDENCE_VAULT.md` | Documents, versions, evidence integrity, sharing, retention |
| `10_CLIENT_PORTAL.md` | Client-facing access and isolation rules |
| `11_BILLING_FINANCIALS.md` | Time, expenses, retainers, invoices, receipts, reconciliation |
| `12_NOTIFICATIONS_CALENDAR.md` | Deadlines, reminders, scheduling, delivery and escalation |
| `13_AI_GOVERNANCE.md` | Controlled AI features, prohibitions, approval and audit |
| `14_TEST_STRATEGY.md` | Unit, integration, RLS, storage, E2E and security testing |
| `15_IMPLEMENTATION_ROADMAP.md` | Dependency-ordered epics and release plan |
| `16_DEFINITION_OF_DONE.md` | Mandatory completion gates; prevents fake completion |
| `17_OPERATIONS_RUNBOOK.md` | Setup, deployments, backups, incidents, offboarding, recovery |
| `18_DESIGN_SYSTEM.md` | Brand, visual language, accessibility and component behavior |
| `19_DECISION_REGISTER.md` | Approved defaults, unresolved business choices, content blockers |
| `20_AGENT_OPERATING_SYSTEM.md` | Claude/Codex/GitHub/Vercel/Supabase working protocol |
| `21_TRACEABILITY_MATRIX.md` | Requirement-to-screen-to-table-to-test mapping |
| `22_EPIC_ACCEPTANCE_CRITERIA.md` | Exact completion conditions for every epic |
| `23_STATE_MACHINES_AND_NUMBERING.md` | Allowed lifecycle transitions and numbering rules |
| `24_CONFIGURATION_CATALOG.md` | Firm-configurable settings and historical snapshot rules |
| `25_RELEASE_CHECKLISTS.md` | PR, staging, module and production launch gates |
| `26_TEST_INFRASTRUCTURE.md` | EPIC-001 commands, fixtures, CI jobs and RLS regression behavior |
| `BATALLA_OS_MASTER_ARCHITECTURE.md` | Stable canonical path for the BatallaOS mandate |
| `27_BATALLA_OS_MASTER_ARCHITECTURE.md` | Full canonical operating-system architecture, role experience, modules and command-center standard |
| `28_OLD_SCHOOL_USER_EXPERIENCE_CONTRACT.md` | Binding requirement that BatallaOS adapt to non-tech-savvy, paper-first users and honor trusted senior contributors without changing permissions |
| `29_PAPER_FIRST_ADOPTION_PLAN.md` | EPIC-004 execution slices for role homes, Dan's Desk, printing, scanning, physical folders, training and parallel adoption |
| `30_VERIFIED_PUBLIC_CONTACT_DETAILS.md` | Owner-confirmed canonical public identity, address, landline, mobile, email and exact four-service list for public content and firm configuration |
| `31_PERSONALIZED_PAPER_FIRST_MASTER_PLAN.md` | Approved consolidated target experience, real-team photography standard, pilot correction program and release sequence |
| `implementation-reports/BATALLA_OS_PROGRAM_STATUS.md` | Program-level truth and current execution correction |
| `implementation-reports/PHASE_1A_EXECUTION_CONTRACT.md` | Binding first usable legal-office workflow contract |
| `implementation-reports/EPIC-001.md` | Exact delivery, verification, migration and remaining gate evidence |
| `implementation-reports/EPIC-004_ROLE_HOMES.md` | Implementation truth, security impact, tests and remaining gates for EPIC-004 role-home slice 1 |
| `BUILD_MANIFEST.json` | Machine-readable phases, epics, gates and prohibited shortcuts |

## Global non-negotiables

- BatallaOS is the complete operating system defined by the 23 modules. Individual epics are subordinate slices, not replacements for the product.
- Everything revolves around the Case Management Core.
- Physical and digital folder records must remain reconcilable.
- The office does not adapt to BatallaOS. BatallaOS adapts to the office.
- The interface must remain old-school, print-first, large-text, obvious, forgiving, and role-specific for Atty. Batalla, Dan Tejada, and the secretary.
- Atty. Batalla receives actual decision items and complete printed packets, not an analytics wall.
- Dan's trusted and influential associate presentation, professional/referral context and recommendation authorship must be visible, but cannot grant permissions, expose his wider network or replace Atty. Batalla's final legal decision; Dan is not the secretary.
- The separate older, non-technology-oriented secretary receives a guided Quick Desk with review-before-save, safe drafts, controlled choices, duplicate protection and a visible uncertainty/escalation path.
- Real approved team photography and authentic office branding are required personalization elements. Public names, titles, biographies and image publication still require their corresponding approval records.
- Firm-facing pilot mode shows only working workflows; unfinished roadmap actions and developer labels remain outside the operating experience.
- Atty. Batalla must be able to print and read complete, organized matter packets regardless of thickness.
- Public contact actions use only the canonical record in `30_VERIFIED_PUBLIC_CONTACT_DETAILS.md`; conflicting historical addresses or calling-card contact values must not reappear.
- No Firebase, Firestore, Genkit, eMango, BarangayOS, barangay workflows, public document buckets, or client-side authorization.
- No real client data, privileged communications, production logs, tokens, or database dumps in Claude or Codex prompts.
- No feature is complete until its UI, server mutation, validation, RLS, audit event, error states, tests, documentation, printable output where applicable, observed usability and rollback path all exist.
- Public claims remain unpublished until verified in writing.
- Nothing legally significant is automatic. AI assists; lawyers decide.
- The system is a law-office operating system, not an automated lawyer or public legal-advice service.
