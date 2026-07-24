import { describe, expect, it } from 'vitest';
import { NOT_LISTED_OWNER, buildStaffOptions } from '@/lib/secretary/office-staff';

describe('office staff selector options', () => {
  const memberships = [
    { user_id: 'u-secretary' },
    { user_id: 'u-attorney' },
    { user_id: 'u-dan' },
    { user_id: 'u-nameless' },
  ];
  const invitations = [
    { accepted_by: 'u-attorney', display_name: 'Atty. Batalla', email: 'a@x.test' },
    { accepted_by: 'u-dan', display_name: 'Dan Tejada', email: 'd@x.test' },
    { accepted_by: 'u-secretary', display_name: null, email: 'sec@x.test' },
  ];

  it('resolves names from invitations and falls back for unknown users', () => {
    const options = buildStaffOptions(memberships, invitations);
    expect(options.find((o) => o.id === 'u-attorney')?.name).toBe('Atty. Batalla');
    // no display_name -> email fallback
    expect(options.find((o) => o.id === 'u-secretary')?.name).toBe('sec@x.test');
    // no invitation at all -> short-id fallback, never blank
    expect(options.find((o) => o.id === 'u-nameless')?.name).toBe('Office user u-namele');
  });

  it('prefers the caller\'s own known display name', () => {
    const options = buildStaffOptions(memberships, invitations, { id: 'u-secretary', name: 'Maria (You)' });
    expect(options.find((o) => o.id === 'u-secretary')?.name).toBe('Maria (You)');
  });

  it('sorts by name and de-duplicates identical names', () => {
    const dupInvites = [
      { accepted_by: 'u-attorney', display_name: 'Same Name', email: null },
      { accepted_by: 'u-dan', display_name: 'Same Name', email: null },
    ];
    const options = buildStaffOptions(
      [{ user_id: 'u-attorney' }, { user_id: 'u-dan' }],
      dupInvites,
    );
    expect(options).toHaveLength(1);
    expect(options[0].name).toBe('Same Name');
  });

  it('exposes a stable sentinel for the not-listed path', () => {
    expect(NOT_LISTED_OWNER).toBe('__not_listed__');
  });
});
