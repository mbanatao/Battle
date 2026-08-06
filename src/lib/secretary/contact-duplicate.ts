// Client/server helpers for duplicate-contact detection. The authoritative,
// firm-scoped matching lives in the search_contact_duplicates RPC (migration
// 202607240001); these mirror its normalization so the UI can decide when to
// search and how to present a candidate, and are unit-tested.

export type DuplicateCandidate = {
  id: string;
  display_name: string;
  contact_type: string;
  email: string | null;
  phone: string | null;
  match_reason: string;
  score: number;
};

export function normalizeName(value: string): string {
  return value.toLowerCase().replace(/\s+/g, ' ').trim();
}

export function normalizePhone(value: string): string {
  return value.replace(/[^0-9]/g, '');
}

export function normalizeEmail(value: string): string {
  return value.trim().toLowerCase();
}

// True when there is enough to run a duplicate search — mirrors the RPC guard so
// the UI never fires an empty search.
export function hasSearchableContact(name: string, phone?: string, email?: string): boolean {
  return (
    normalizeName(name).length >= 2 ||
    normalizePhone(phone ?? '').length >= 3 ||
    normalizeEmail(email ?? '').length >= 3
  );
}

// A short, non-sensitive one-line hint for a possible-match card.
export function contactHint(candidate: DuplicateCandidate): string {
  return [candidate.phone, candidate.email].filter((part) => part && part.trim().length > 0).join(' · ');
}
