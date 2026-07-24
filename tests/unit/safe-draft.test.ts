import { describe, expect, it } from 'vitest';
import {
  draftStorageKey,
  formatDraftSavedAt,
  isMeaningfulDraft,
  parseDraft,
  serializeDraft,
} from '@/lib/secretary/safe-draft';

type Sample = { name: string; note: string };

const isEmptySample = (value: Sample) => value.name.trim() === '' && value.note.trim() === '';

describe('safe draft helpers', () => {
  it('namespaces storage keys by form and scope', () => {
    expect(draftStorageKey('office-call', 'new')).toBe('batalla:draft:office-call:new');
    expect(draftStorageKey('office-call', 'new')).not.toBe(draftStorageKey('office-call', 'other'));
  });

  it('round-trips a draft envelope', () => {
    const fixedNow = () => new Date('2026-07-23T10:00:00.000Z');
    const raw = serializeDraft<Sample>({ name: 'Ana', note: 'call back' }, fixedNow);
    const parsed = parseDraft<Sample>(raw);
    expect(parsed?.values).toEqual({ name: 'Ana', note: 'call back' });
    expect(parsed?.savedAt).toBe('2026-07-23T10:00:00.000Z');
  });

  it('rejects missing, malformed or non-envelope drafts', () => {
    expect(parseDraft(null)).toBeNull();
    expect(parseDraft('not json')).toBeNull();
    expect(parseDraft('{"values":{}}')).toBeNull(); // no savedAt
    expect(parseDraft('123')).toBeNull();
    expect(parseDraft('{"savedAt":"x"}')).toBeNull(); // no values
  });

  it('only treats a non-empty form as a meaningful draft', () => {
    expect(isMeaningfulDraft({ name: '', note: '' }, isEmptySample)).toBe(false);
    expect(isMeaningfulDraft({ name: 'Ana', note: '' }, isEmptySample)).toBe(true);
  });

  it('formats a saved timestamp, tolerating bad input', () => {
    expect(formatDraftSavedAt('not-a-date')).toBe('earlier');
    expect(formatDraftSavedAt('2026-07-23T10:00:00.000Z')).not.toBe('earlier');
  });
});
