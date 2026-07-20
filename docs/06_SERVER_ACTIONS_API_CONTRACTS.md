# Server Actions and API Contracts

## General contract

Every protected mutation must:

1. Parse input using Zod or equivalent strict schema.
2. Verify authenticated user server-side.
3. Resolve active firm membership.
4. Verify role and matter/object permission.
5. Verify AAL2 where required.
6. Enforce idempotency for retried operations.
7. Perform authoritative mutation in a database transaction or secure RPC.
8. Write audit/event history in the same transaction when possible.
9. Return a typed success or safe error object.
10. Never return database internals, secrets or unauthorized object existence.

## Error envelope

```ts
interface ActionError {
  ok: false;
  code:
    | 'UNAUTHENTICATED'
    | 'FORBIDDEN'
    | 'MFA_REQUIRED'
    | 'VALIDATION_FAILED'
    | 'NOT_FOUND'
    | 'CONFLICT'
    | 'STALE_VERSION'
    | 'RATE_LIMITED'
    | 'DEPENDENCY_FAILED'
    | 'INTERNAL_ERROR';
  message: string;
  fieldErrors?: Record<string, string[]>;
  requestId: string;
}
```

Do not distinguish forbidden from nonexistent confidential objects in a way that leaks their existence.

## Query rules

- Prefer server components or server-side query functions.
- Select explicit columns; never use broad `select('*')` on sensitive screens.
- Pagination is mandatory for operational lists.
- Filters are validated and bounded.
- Export is a separate approved workflow, not “fetch all.”
- Search uses permission-enforced database functions or tables.

## Required action families

### Identity and administration

- `inviteFirmMember`
- `acceptFirmInvitation`
- `changeMembershipRole`
- `disableFirmMember`
- `revokeUserSessions`
- `grantExternalMatterAccess`
- `revokeExternalMatterAccess`
- `requestEmergencyMatterAccess`

### Intake and conflict

- `triageInquiry`
- `createIntakeFromInquiry`
- `updateIntake`
- `submitConflictCheck`
- `reviewConflictCandidate`
- `recordConflictDecision`
- `approveEngagement`
- `convertIntakeToMatter`

#### Implemented `createIntakeFromInquiry`

The Phase 1A conversion action accepts only:

- inquiry ID and caller-generated UUID idempotency key;
- internal summary, jurisdiction and bounded urgency;
- up to 20 missing-information items; and
- up to 20 additional person/organization parties with optional contact details, alias, proposed role, potential-adversity flag and relationship note.

It never accepts a client-supplied firm, actor, owner, internal reference, status or authorization claim. The server action strictly parses the form, resolves the signed-in active firm context, permits only the intake-team roles, generates a request UUID and calls `create_intake_from_inquiry`.

The security-definer database function independently resolves `auth.uid()`, requires an active same-firm intake-team membership, locks the inquiry, and enforces idempotency. One transaction creates the prospective-client contact, intake, prospect party, any additional contacts/aliases/parties, immutable conversion record, inquiry assignment and request-correlated `intake.created` audit event. Any validation or database failure rolls the entire conversion back. Authenticated clients receive read access through RLS but cannot insert directly into the three intake tables.

Success returns the intake UUID, random internal intake reference, linked public inquiry reference and a replay flag. Safe failures map to `FORBIDDEN`, `VALIDATION_FAILED`, `CONFLICT` or `INTERNAL_ERROR` with the request ID and without database details. This action does not perform duplicate merging, referral attribution, conflict search, engagement approval or matter opening.

### Contacts

- `createContact`
- `updateContact`
- `addContactAlias`
- `createContactRelationship`
- `recordReferralAttribution`
- `updateReferralFollowUp`
- `proposeContactMerge`
- `approveContactMerge`

Referral actions require source/provenance, confidentiality and permission scope. They may attribute an introduction to Dan or another authorized relationship owner, but must not add matter membership, reveal the owner's wider contact network or perform secretary intake actions implicitly.

### Matters

- `createMatter`
- `updateMatter`
- `changeMatterStatus`
- `assignResponsibleLawyer`
- `addMatterParty`
- `addMatterMember`
- `changeMatterMemberAccess`
- `removeMatterMember`
- `closeMatter`
- `reopenMatter`

### Tasks/calendar

- `createTask`
- `updateTask`
- `completeTask`
- `createDeadline`
- `confirmDeadline`
- `reviseDeadline`
- `createEvent`
- `updateEvent`
- `acknowledgeReminder`

### Documents/evidence

- `createUploadSession`
- `finalizeUploadedVersion`
- `createDocumentVersion`
- `changeDocumentStatus`
- `createSignedDownloadUrl`
- `shareDocumentWithPortalUser`
- `revokeDocumentShare`
- `registerEvidenceItem`
- `recordEvidenceCustodyEvent`
- `generateDocumentFromTemplate`

### Portal/communications

- `invitePortalUser`
- `revokePortalUser`
- `createPortalThread`
- `sendMatterMessage`
- `createClientRequest`
- `completeClientRequest`
- `acknowledgePortalObject`

### Billing

- `createTimeEntry`
- `approveTimeEntry`
- `createExpenseEntry`
- `approveExpenseEntry`
- `createDraftInvoice`
- `issueInvoice`
- `voidInvoice`
- `recordManualPayment`
- `reconcileProviderPayment`
- `issueReceipt`

### Security/operations

- `requestExport`
- `approveExport`
- `createExportDownloadUrl`
- `placeLegalHold`
- `releaseLegalHold`
- `openSecurityIncident`
- `resolveSecurityIncident`

## Optimistic concurrency

Updates to matters, tasks, documents, billing configuration and other mutable records include `expectedRowVersion`. Database functions update only when current version matches and increment it atomically. Mismatch returns `STALE_VERSION` with no silent overwrite.

## Idempotency

Public submissions, intake conversion, uploads, invoice issuance, payments and notification dispatch use caller-generated idempotency keys stored with result references.

For public inquiries, the Next.js route validates the UUID `Idempotency-Key`, derives a source HMAC with a server-only secret, generates a request ID and calls the service-role-only `submit_public_inquiry` function. A first acceptance returns HTTP `201` with the random public reference; a replay returns HTTP `200` with the same reference; a database limit returns HTTP `429` with `Retry-After`. All responses are `no-store`, and public errors never expose database details or the source signal.

## Audit event naming

Use stable dotted names:

```text
intake.created
conflict.decision_recorded
matter.opened
matter.access_granted
deadline.revised
document.version_uploaded
document.shared
invoice.issued
payment.reconciled
security.emergency_access_used
export.downloaded
```

Audit metadata contains identifiers and redacted diffs, not document bodies or secrets.
