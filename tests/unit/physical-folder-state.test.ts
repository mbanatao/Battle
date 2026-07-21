import { describe, expect, it } from 'vitest';
import {
  allowedPhysicalFolderActions,
  formatPhysicalFolderLocation,
  formatPhysicalFolderStatus,
  physicalFolderMovementAllowed,
} from '@/lib/validation/physical-folder';

describe('physical folder state rules', () => {
  it('allows only sensible actions while a folder is in storage', () => {
    expect(allowedPhysicalFolderActions('in_storage')).toEqual([
      'relocated',
      'checked_out',
      'marked_missing',
      'archived',
    ]);
    expect(physicalFolderMovementAllowed('in_storage', 'returned')).toBe(false);
  });

  it('requires a checked-out folder to be returned or marked missing', () => {
    expect(allowedPhysicalFolderActions('checked_out')).toEqual([
      'returned',
      'marked_missing',
    ]);
    expect(physicalFolderMovementAllowed('checked_out', 'relocated')).toBe(false);
  });

  it('keeps missing and archived folders fail-closed', () => {
    expect(allowedPhysicalFolderActions('missing')).toEqual(['found']);
    expect(allowedPhysicalFolderActions('archived')).toEqual([]);
  });

  it('formats plain-language state and location labels', () => {
    expect(formatPhysicalFolderStatus('checked_out')).toBe('Checked Out');
    expect(
      formatPhysicalFolderLocation({ cabinet: 'Cabinet A', drawer: 'Drawer 2', shelf: null }),
    ).toBe('Cabinet A · Drawer 2');
  });
});
