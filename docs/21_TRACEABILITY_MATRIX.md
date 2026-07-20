# Traceability Matrix

This is the minimum mapping. Each epic expands it with concrete test IDs.

| Module | Requirements | Primary screens | Core tables | Mandatory tests | Epic |
|---|---|---|---|---|---|
| Public/CMS | PUB-001..008, PAP-009..010 | Public pages, inquiry reference acknowledgment, content admin | inquiries, private public-submission rate limits, site_content, privacy_consents, content_versions | `public-submission.test.ts`, `public-inquiry-route.test.ts`, `InquiryForm.test.tsx`, `001_rls_isolation.test.sql`; form abuse, idempotency, consent version, immutable source, draft leakage, approval, phone-button/mobile check | 060 / 011 foundation |
| Identity | IAM-001..008 | Login, users, security | memberships, membership_security, grants | cross-role, AAL2, revoke | 002 |
| Intake | INT-001..002 and INT-008 bounded slice; INT-007 pending | Inquiry queue/detail, conversion form, intake list/detail | inquiries, contacts, contact_aliases, intakes, intake_parties, intake_conversions | `intake-validation.test.ts`, `IntakeConversionForm.test.tsx`, `intake-conversion-action.test.ts`, `001_rls_isolation.test.sql`; strict input, transactional rollback, idempotency binding/replay, same-firm permission, direct-insert denial, immutable linkage and request-correlated audit | 011 partial |
| Conflict | INT-003..006 | Conflict review | conflict_* | candidate search, decision gates | 012 |
| Contacts | CRM-001..007 | Contacts, organizations, Relationships & Referrals | contacts, details, relationships, referral_attributions, merge | duplicate/merge/cross-firm, referral provenance, network non-escalation | 010 |
| Matters | MAT-001..009 | Matter list/workspace | matters, parties, memberships, status events | matter isolation, stale version, transitions | 013-015 |
| Calendar | CAL-001..007 | Tasks, calendar, deadline detail | tasks, deadlines, events, reminders | revision history, escalation, sync conflict | 015,020,021 |
| Documents | DOC-001..009 | Vault, preview, templates | documents, versions, shares, evidence | path isolation, immutable version, revoked share | 022-025 |
| Portal | POR-001..007 | Portal routes | portal users/memberships/shares/messages | other-matter denial, revoked session, payload filtering | 030-033 |
| Billing | BIL-001..009 | Time, expenses, invoices | arrangements, entries, invoices, payments | decimal totals, immutable issue, reconciliation | 040-045 |
| Security | SEC-001..010 | Audit, security, exports | audit, exports, holds, incidents | RLS matrix, export expiry, legal hold | 003,050-052 |
| AI | AI-001..006 | AI review surface | AI jobs/audit references | prompt injection, matter scope, human approval | 053-054 |
| Paper-first adoption | PAP-001..014 | Today, Dan's Desk, Relationships & Referrals, Reviews, Quick Desk, Scan, Print, Find Folder | profiles, memberships, matter_memberships, recommendations, contacts, contact_relationships, referral_attributions, physical_folders, folder_movements, scan_sessions, print_jobs, packet_versions | `workspace-presentation.test.ts`, `RoleHome.test.tsx`, `001_rls_isolation.test.sql`; Dan/secretary persona separation, role usability, referral provenance, network non-escalation, attributed recommendation/final-decision separation, permission non-escalation, packet completeness, QR authorization, scan retry, paper/digital reconciliation | 004 and every staff epic |
| Quality | NFR-001..008 | All | All | `tests/unit`, `tests/components`, `tests/integration`, `tests/e2e`, `supabase/tests`, build | 001 onward |
