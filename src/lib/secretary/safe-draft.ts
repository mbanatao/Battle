'use client';

import { useCallback, useEffect, useRef, useState } from 'react';

// Safe drafts for secretary workflows: the older, non-technical user must never
// lose what she typed because of an accidental reload, timeout or misclick.
// Form values are autosaved to the browser and offered back for recovery.

export type DraftEnvelope<T> = { savedAt: string; values: T };

export function draftStorageKey(formId: string, scopeId: string): string {
  return `batalla:draft:${formId}:${scopeId}`;
}

export function serializeDraft<T>(values: T, now: () => Date = () => new Date()): string {
  const envelope: DraftEnvelope<T> = { savedAt: now().toISOString(), values };
  return JSON.stringify(envelope);
}

export function parseDraft<T>(raw: string | null): DraftEnvelope<T> | null {
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw) as unknown;
    if (
      !parsed ||
      typeof parsed !== 'object' ||
      !('values' in parsed) ||
      !('savedAt' in parsed) ||
      typeof (parsed as DraftEnvelope<T>).savedAt !== 'string'
    ) {
      return null;
    }
    return parsed as DraftEnvelope<T>;
  } catch {
    return null;
  }
}

// A draft is worth restoring only if it differs from the empty form, so we never
// nag the secretary about an untouched blank form.
export function isMeaningfulDraft<T>(values: T, isEmpty: (value: T) => boolean): boolean {
  return !isEmpty(values);
}

export function formatDraftSavedAt(savedAt: string): string {
  const date = new Date(savedAt);
  return Number.isNaN(date.getTime()) ? 'earlier' : date.toLocaleString();
}

const AUTOSAVE_DEBOUNCE_MS = 500;

/**
 * Autosaves `values` to the browser under a stable key, and returns any
 * previously saved draft for recovery. `isEmpty` must be a stable reference
 * (define it at module scope) describing when the form has nothing worth
 * keeping.
 */
export function useSafeDraft<T>(options: {
  formId: string;
  scopeId: string;
  values: T;
  isEmpty: (value: T) => boolean;
  enabled?: boolean;
}): {
  restored: DraftEnvelope<T> | null;
  clearDraft: () => void;
  dismissRestored: () => void;
} {
  const { formId, scopeId, values, isEmpty, enabled = true } = options;
  const key = draftStorageKey(formId, scopeId);
  const [restored, setRestored] = useState<DraftEnvelope<T> | null>(null);
  const readOnce = useRef(false);

  useEffect(() => {
    if (!enabled || readOnce.current || typeof window === 'undefined') return;
    readOnce.current = true;
    const envelope = parseDraft<T>(window.localStorage.getItem(key));
    if (envelope && isMeaningfulDraft(envelope.values, isEmpty)) {
      // One-time read of the browser draft on mount. A lazy initializer cannot
      // read localStorage without an SSR hydration mismatch, so syncing from the
      // external store here is the correct pattern.
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setRestored(envelope);
    }
  }, [key, enabled, isEmpty]);

  useEffect(() => {
    if (!enabled || typeof window === 'undefined') return;
    const handle = window.setTimeout(() => {
      if (isEmpty(values)) {
        window.localStorage.removeItem(key);
      } else {
        window.localStorage.setItem(key, serializeDraft(values));
      }
    }, AUTOSAVE_DEBOUNCE_MS);
    return () => window.clearTimeout(handle);
  }, [key, values, isEmpty, enabled]);

  const clearDraft = useCallback(() => {
    if (typeof window !== 'undefined') window.localStorage.removeItem(key);
    setRestored(null);
  }, [key]);

  const dismissRestored = useCallback(() => setRestored(null), []);

  return { restored, clearDraft, dismissRestored };
}
