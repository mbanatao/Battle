import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { IntakeConversionForm } from '@/components/intake/IntakeConversionForm';
import type { IntakeActionState } from '@/app/(dashboard)/dashboard/inquiries/[id]/actions';

describe('IntakeConversionForm', () => {
  it('keeps the prospective client automatic and guides staff through structured party capture', async () => {
    const user = userEvent.setup();
    const action = vi.fn(
      async (_state: IntakeActionState, _formData: FormData): Promise<IntakeActionState> => ({
        ok: true,
        message: 'The structured intake was created and assigned to you.',
        requestId: '80000000-0000-4000-8000-000000000001',
        intakeId: '70000000-0000-4000-8000-000000000001',
        intakeReference: 'INT-A1B2C3D4E5F60708',
        publicReference: 'INQ-A1B2C3D4E5F60708',
        replayed: false,
      }),
    );

    render(
      <IntakeConversionForm
        action={action}
        idempotencyKey="90000000-0000-4000-8000-000000000001"
        inquiryId="30000000-0000-4000-8000-000000000001"
        inquiryMessage="This is a fictional inquiry message long enough for automated testing."
        ownerName="Synthetic Secretary"
        prospectName="Synthetic Prospect"
      />,
    );

    expect(screen.getByText('Synthetic Prospect')).toBeVisible();
    expect(screen.getByText('Owner: Synthetic Secretary')).toBeVisible();
    expect(screen.getByText(/Dan's title, relationships or influence do not change/i)).toBeVisible();

    await user.type(
      screen.getByLabelText('Jurisdiction or location'),
      'Synthetic City, Philippines',
    );
    await user.click(screen.getByRole('button', { name: 'Add a person or organization' }));
    await user.type(screen.getByLabelText('Name'), 'Synthetic Adverse Organization');
    await user.clear(screen.getByLabelText('Role in the request'));
    await user.type(screen.getByLabelText('Role in the request'), 'related_entity');
    await user.type(screen.getByLabelText('Alias or former name (optional)'), 'Synthetic Alias');
    await user.click(screen.getByRole('button', { name: 'Create intake record' }));

    await waitFor(() => expect(action).toHaveBeenCalledTimes(1));
    const submittedForm = action.mock.calls[0][1];
    expect(submittedForm.get('idempotencyKey')).toBe(
      '90000000-0000-4000-8000-000000000001',
    );
    expect(JSON.parse(String(submittedForm.get('parties')))).toEqual([
      expect.objectContaining({
        contactType: 'person',
        displayName: 'Synthetic Adverse Organization',
        alias: 'Synthetic Alias',
        proposedRole: 'related_entity',
        isAdverse: true,
      }),
    ]);
    expect(await screen.findByTestId('intake-conversion-success')).toHaveTextContent(
      'INT-A1B2C3D4E5F60708',
    );
  });

  it('lets staff remove an accidental additional party before saving', async () => {
    const user = userEvent.setup();
    const action = vi.fn(async (state: IntakeActionState) => state);

    render(
      <IntakeConversionForm
        action={action}
        idempotencyKey="90000000-0000-4000-8000-000000000001"
        inquiryId="30000000-0000-4000-8000-000000000001"
        inquiryMessage="This is a fictional inquiry message long enough for automated testing."
        ownerName="Synthetic Secretary"
        prospectName="Synthetic Prospect"
      />,
    );

    await user.click(screen.getByRole('button', { name: 'Add a person or organization' }));
    expect(screen.getByRole('group', { name: 'Additional party 1' })).toBeVisible();
    await user.click(screen.getByRole('button', { name: 'Remove' }));
    expect(screen.queryByRole('group', { name: 'Additional party 1' })).not.toBeInTheDocument();
  });
});
