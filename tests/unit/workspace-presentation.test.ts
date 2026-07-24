import { describe, expect, it } from 'vitest';
import {
  getWorkspacePresentation,
  resolveWorkspaceKind,
} from '@/lib/dashboard/workspace';
import type { FirmContext, MembershipRole, WorkspaceProfile } from '@/types/domain';

function makeContext(
  role: MembershipRole,
  workspaceProfile: WorkspaceProfile,
  displayName = 'Synthetic Office User',
): FirmContext {
  return {
    userId: '10000000-0000-0000-0000-000000000099',
    userEmail: 'office.user@example.test',
    profile: {
      id: '10000000-0000-0000-0000-000000000099',
      display_name: displayName,
    },
    firm: {
      id: '20000000-0000-0000-0000-000000000099',
      name: 'Synthetic Law Office',
      slug: 'synthetic-law-office',
      status: 'active',
    },
    membership: {
      id: '30000000-0000-0000-0000-000000000099',
      firm_id: '20000000-0000-0000-0000-000000000099',
      user_id: '10000000-0000-0000-0000-000000000099',
      role,
      workspace_profile: workspaceProfile,
      status: 'active',
      created_at: '2026-07-20T00:00:00.000Z',
    },
  };
}

describe('role-home presentation', () => {
  it('resolves the managing partner default to the Executive Command Center', () => {
    const presentation = getWorkspacePresentation(
      makeContext('managing_partner', 'role_default', 'Synthetic Managing Lawyer'),
    );

    expect(presentation.kind).toBe('executive_command_center');
    expect(presentation.label).toBe('Executive Command Center');
    expect(presentation.actions.map((action) => action.label)).toEqual([
      'Today',
      'Cases',
      'Hearings',
      'Review',
      'Print Center',
      'Needs Review',
      'Monthly Report',
    ]);
  });

  it("uses configured profile data for Dan's Desk without using the name as authorization", () => {
    const presentation = getWorkspacePresentation(
      makeContext('associate', 'dan_desk', 'Synthetic Senior Associate'),
    );

    expect(presentation.kind).toBe('dan_desk');
    expect(presentation.heading).toContain('Synthetic Senior Associate');
    expect(presentation.internalTitle).toBe('Trusted Senior Associate');
    expect(presentation.actions.map((action) => action.label)).toContain(
      'Relationships & Referrals',
    );
    expect(presentation.actions.map((action) => action.label)).not.toContain('New Client');
    expect(presentation.actions.map((action) => action.label)).not.toContain('Scan');
    expect(presentation.guardrail).toContain('never expand access');
  });

  it('keeps the secretary in a separate Quick Desk with direct clerical workflows', () => {
    const presentation = getWorkspacePresentation(
      makeContext('legal_secretary', 'role_default', 'Synthetic Secretary'),
    );

    expect(presentation.kind).toBe('secretary_quick_desk');
    expect(presentation.actions.map((action) => action.label)).toEqual([
      'New Client',
      'Scan',
      'Schedule',
      'Print',
      'Calls',
      'Find Folder',
      'Send for Checking',
    ]);
    expect(presentation.actions.find((action) => action.key === 'scan')).toMatchObject({
      href: '/dashboard/scan',
      availability: 'available',
    });
    expect(presentation.actions.find((action) => action.key === 'calls')).toMatchObject({
      href: '/dashboard/calls',
      availability: 'available',
    });
    expect(presentation.actions.find((action) => action.key === 'find_folder')).toMatchObject({
      href: '/dashboard/folders',
      availability: 'available',
    });
    expect(presentation.actions.map((action) => action.label)).not.toContain(
      'My Recommendations',
    );
    expect(presentation.actions.map((action) => action.label)).not.toContain(
      'Relationships & Referrals',
    );
  });

  it('falls back safely when a workspace profile is incompatible with the firm role', () => {
    expect(resolveWorkspaceKind('legal_secretary', 'dan_desk')).toBe('secretary_quick_desk');
    expect(resolveWorkspaceKind('associate', 'secretary_quick_desk')).toBe('standard');
    expect(resolveWorkspaceKind('billing', 'executive_command_center')).toBe('standard');
  });

  it('does not personalize every associate as Dan', () => {
    const presentation = getWorkspacePresentation(
      makeContext('associate', 'role_default', 'Synthetic Associate'),
    );

    expect(presentation.kind).toBe('standard');
    expect(presentation.label).toBe('Office Workspace');
  });
});
