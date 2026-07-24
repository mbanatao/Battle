import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { RoleHome } from '@/components/dashboard/RoleHome';
import { getWorkspacePresentation } from '@/lib/dashboard/workspace';
import type { FirmContext, MembershipRole, WorkspaceProfile } from '@/types/domain';

function makeContext(role: MembershipRole, workspaceProfile: WorkspaceProfile): FirmContext {
  return {
    userId: '10000000-0000-0000-0000-000000000088',
    userEmail: 'role.home@example.test',
    profile: {
      id: '10000000-0000-0000-0000-000000000088',
      display_name: 'Synthetic Role User',
    },
    firm: {
      id: '20000000-0000-0000-0000-000000000088',
      name: 'Synthetic Law Office',
      slug: 'synthetic-law-office',
      status: 'active',
    },
    membership: {
      id: '30000000-0000-0000-0000-000000000088',
      firm_id: '20000000-0000-0000-0000-000000000088',
      user_id: '10000000-0000-0000-0000-000000000088',
      role,
      workspace_profile: workspaceProfile,
      status: 'active',
      created_at: '2026-07-20T00:00:00.000Z',
    },
  };
}

describe('RoleHome', () => {
  it("renders Dan's live actions and hides unbuilt slices from the firm pilot", () => {
    const presentation = getWorkspacePresentation(makeContext('associate', 'dan_desk'));

    render(
      <RoleHome
        presentation={presentation}
        hasDataError={false}
        metrics={[
          {
            key: 'my_open_cases',
            label: 'My open cases',
            value: 2,
            description: 'Synthetic authorized cases.',
          },
        ]}
      />,
    );

    expect(screen.getByTestId('role-home')).toHaveAttribute('data-workspace', 'dan_desk');
    expect(screen.getByRole('heading', { name: 'Good day, Synthetic Role User.' })).toBeVisible();
    expect(screen.getByRole('link', { name: /Reviews for Me/i })).toHaveAttribute(
      'href',
      '/dashboard/tasks',
    );
    // Pilot mode (the default) must not expose planned, dead "Next slice" cards.
    expect(screen.queryByText('My Recommendations')).not.toBeInTheDocument();
    expect(screen.queryByText('Next slice')).not.toBeInTheDocument();
    // The role guardrail copy still appears in the header.
    expect(screen.getByText(/final legal decision/i)).toBeVisible();
  });

  it('shows planned slices with a Next slice label only in roadmap mode', () => {
    const presentation = getWorkspacePresentation(makeContext('associate', 'dan_desk'));

    render(
      <RoleHome
        presentation={presentation}
        mode="roadmap"
        hasDataError={false}
        metrics={[]}
      />,
    );

    expect(
      screen.getByText('My Recommendations').closest('[data-availability="next_slice"]'),
    ).not.toBeNull();
    expect(screen.getAllByText('Next slice').length).toBeGreaterThan(0);
  });

  it('shows a safe loading warning without replacing failed counts with zero', () => {
    const presentation = getWorkspacePresentation(
      makeContext('legal_secretary', 'secretary_quick_desk'),
    );

    render(
      <RoleHome
        presentation={presentation}
        hasDataError
        metrics={[
          {
            key: 'new_inquiries',
            label: 'New inquiries',
            value: null,
            description: 'Synthetic first contacts.',
          },
        ]}
      />,
    );

    expect(screen.getByRole('status')).toHaveTextContent('could not be loaded');
    expect(screen.getByText('—')).toBeVisible();
    expect(screen.queryByText('My Recommendations')).not.toBeInTheDocument();
    expect(screen.getByText('New Client')).toBeVisible();
  });
});
