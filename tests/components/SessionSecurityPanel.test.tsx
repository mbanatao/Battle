import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { SessionSecurityPanel } from '@/components/auth/SessionSecurityPanel';

const mocks = vi.hoisted(() => ({
  signOut: vi.fn(),
  replace: vi.fn(),
  refresh: vi.fn(),
}));

vi.mock('next/navigation', () => ({
  useRouter: () => ({
    replace: mocks.replace,
    refresh: mocks.refresh,
  }),
}));

vi.mock('@/lib/supabase/client', () => ({
  createClient: () => ({
    auth: {
      signOut: mocks.signOut,
    },
  }),
}));

describe('SessionSecurityPanel', () => {
  afterEach(() => {
    vi.clearAllMocks();
  });

  it('revokes other sessions while keeping the current browser signed in', async () => {
    const user = userEvent.setup();
    mocks.signOut.mockResolvedValue({ error: null });

    render(<SessionSecurityPanel />);

    await user.click(screen.getByRole('button', { name: 'Sign out other devices' }));

    await waitFor(() => expect(mocks.signOut).toHaveBeenCalledWith({ scope: 'others' }));
    expect(await screen.findByRole('status')).toHaveTextContent(
      'Other signed-in sessions were revoked. This browser remains signed in.',
    );
    expect(mocks.replace).not.toHaveBeenCalled();
  });

  it('requires confirmation before signing out every device', async () => {
    const user = userEvent.setup();
    mocks.signOut.mockResolvedValue({ error: null });

    render(<SessionSecurityPanel />);

    await user.click(screen.getByRole('button', { name: 'Sign out everywhere' }));
    expect(mocks.signOut).not.toHaveBeenCalled();

    await user.click(screen.getByRole('button', { name: 'Confirm sign out everywhere' }));

    await waitFor(() => expect(mocks.signOut).toHaveBeenCalledWith({ scope: 'global' }));
    expect(mocks.replace).toHaveBeenCalledWith('/login?reason=signed-out-everywhere');
    expect(mocks.refresh).toHaveBeenCalledTimes(1);
  });

  it('shows an error when session revocation fails', async () => {
    const user = userEvent.setup();
    mocks.signOut.mockResolvedValue({ error: new Error('network') });

    render(<SessionSecurityPanel />);
    await user.click(screen.getByRole('button', { name: 'Sign out other devices' }));

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Other signed-in sessions could not be revoked.',
    );
  });
});
