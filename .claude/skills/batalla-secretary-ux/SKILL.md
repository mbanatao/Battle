---
name: batalla-secretary-ux
description: Secretary Quick Desk UX contract for BatallaOS — write-it-down → please-check → save-to-queue, one task at a time, review-before-save, safe drafts, duplicate protection, Needs Review, ordinary-language errors. Use when building or changing any secretary-facing workflow.
---

# BatallaOS secretary UX

The secretary is a patient, non-technical, paper-first user. Routines are
guided, forgiving and single-purpose.

## Read first

- `docs/28_OLD_SCHOOL_USER_EXPERIENCE_CONTRACT.md`
- `docs/31_PERSONALIZED_PAPER_FIRST_MASTER_PLAN.md` (secretary section)
- `docs/10`-style error guidance and ordinary-language wording.

## The reusable pattern

`Write it down → Please check → Save and add to the office queue.`

Apply to New Client, Calls, Schedule, Scan, Folder movements, Print requests.

## Requirements

- Large readable controls; one task at a time; minimal typing.
- Safe back navigation; auto-save; recoverable drafts (user/firm scoped,
  expiring, discardable) — never keep sensitive drafts indefinitely in
  localStorage.
- Retry safety and duplicate-submit protection.
- A review screen before anything important is saved.
- After completion, show the next owner.
- Duplicate contact detection (normalized name/phone/email/aliases): offer
  Use Existing / Deliberately Create Separate / Send to Needs Review — never
  silently merge.
- A visible "I'm not sure — send this for checking" path (Needs Review).
- Ordinary-language errors that retain input; no raw `alert()`; no developer
  jargon or codes shown to the user (log a redacted support reference server
  side).
- Staff selectors use immutable IDs + approved familiar names, plus
  "Office Queue" and "Not Yet Assigned".
