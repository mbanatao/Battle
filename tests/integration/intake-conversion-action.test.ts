// @vitest-environment node

import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { FirmContext, MembershipRole } from '@/types/domain';

const { createClientMock, requireFirmContextMock, revalidatePathMock, rpcMock } = vi.hoisted(
  () => ({
    createClientMock: vi.fn(),
    requireFirmContextMock: vi.fn(),
    revalidatePathMock: vi.fn(),
    rpcMock: vi.fn(),
  }),
);

vi.mock('@/lib/auth/current-firm', () => ({
  requireFirmContext: requireFirmContextMock,
}));

vi.mock('@/lib/supabase/server', () => ({
  createClient: createClientMock,
}));

vi.mock('next/cache', () => ({
  revalidatePath: revalidatePathMock,
}));

import { createIntakeFromInquiryAction } from '@/app/(dashboard)/dashboard/inquiries/[id]/actions';
import type { IntakeActionState } from '@/app/(dashboard)/dashboard/inquiries/[id]/actions';

const intakeId = '70000000-0000-4000-8000-000000000001';
const initialIntakeActionState: IntakeActionState = {
  ok: false,
  code: null,
  message: null,
  requestId: null,
};

describe('createIntakeFromInquiryAction', () => {
  beforeEach(() => {
    rpcMock.mockReset();
    createClientMock.mockReset();
    requireFirmContextMock.mockReset();
    revalidatePathMock.mockReset();
    createClientMock.mockResolvedValue({ rpc: rpcMock });
    requireFirmContextMock.mockResolvedValue(makeContext('legal_secretary'));
  });

  it('derives authorization server-side and calls the transactional conversion RPC', async () => {
    rpcMock.mockResolvedValue({
      data: {
        status: 'created',
        intake_id: intakeId,
        intake_reference: 'INT-A1B2C3D4E5F60708',
        public_reference: 'INQ-A1B2C3D4E5F60708',
        replayed: false,
      },
      error: null,
    });

    const result = await createIntakeFromInquiryAction(initialIntakeActionState, makeFormData());

    expect(result).toMatchObject({
      ok: true,
      intakeId,
      intakeReference: 'INT-A1B2C3D4E5F60708',
      replayed: false,
    });
    expect(rpcMock).toHaveBeenCalledWith('create_intake_from_inquiry', {
      p_idempotency_key: '90000000-0000-4000-8000-000000000001',
      p_inquiry_id: '30000000-0000-4000-8000-000000000001',
      p_jurisdiction: 'Synthetic City, Philippines',
      p_missing_information: ['Exact date of fictional event'],
      p_parties: [
        {
          contact_type: 'organization',
          display_name: 'Synthetic Adverse Organization',
          email: null,
          phone: null,
          alias: 'Synthetic Adverse Org',
          proposed_role: 'adverse_party',
          is_adverse: true,
          relationship_note: 'Fictional organization for testing.',
        },
      ],
      p_request_id: expect.any(String),
      p_summary: 'A fictional matter summary used only for automated testing.',
      p_urgency: 'time_sensitive',
    });
    expect(revalidatePathMock).toHaveBeenCalledWith(`/dashboard/intakes/${intakeId}`);
  });

  it('rejects malformed fields before resolving identity or opening a database client', async () => {
    const formData = makeFormData();
    formData.set('summary', 'Too short');

    const result = await createIntakeFromInquiryAction(initialIntakeActionState, formData);

    expect(result).toMatchObject({ ok: false, code: 'VALIDATION_FAILED' });
    expect(requireFirmContextMock).not.toHaveBeenCalled();
    expect(createClientMock).not.toHaveBeenCalled();
  });

  it('denies billing staff without trusting a form-supplied role or firm', async () => {
    requireFirmContextMock.mockResolvedValue(makeContext('billing'));

    const result = await createIntakeFromInquiryAction(initialIntakeActionState, makeFormData());

    expect(result).toMatchObject({ ok: false, code: 'FORBIDDEN' });
    expect(createClientMock).not.toHaveBeenCalled();
    expect(rpcMock).not.toHaveBeenCalled();
  });

  it('returns a safe permission message without exposing database details', async () => {
    const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    rpcMock.mockResolvedValue({ data: null, error: { code: '42501', message: 'sensitive detail' } });

    const result = await createIntakeFromInquiryAction(initialIntakeActionState, makeFormData());

    expect(result).toMatchObject({
      ok: false,
      code: 'FORBIDDEN',
      message: 'This inquiry is not available for intake conversion.',
    });
    expect(JSON.stringify(result)).not.toContain('sensitive detail');
    expect(errorSpy).toHaveBeenCalledWith(
      'Structured intake conversion failed',
      expect.objectContaining({ databaseCode: '42501' }),
    );
  });

  it('recognizes a verified idempotent replay as success', async () => {
    rpcMock.mockResolvedValue({
      data: {
        status: 'created',
        intake_id: intakeId,
        intake_reference: 'INT-A1B2C3D4E5F60708',
        public_reference: 'INQ-A1B2C3D4E5F60708',
        replayed: true,
      },
      error: null,
    });

    const result = await createIntakeFromInquiryAction(initialIntakeActionState, makeFormData());

    expect(result).toMatchObject({ ok: true, replayed: true });
    if (result.ok) {
      expect(result.message).toContain('already converted');
    }
  });
});

function makeFormData() {
  const formData = new FormData();
  formData.set('inquiryId', '30000000-0000-4000-8000-000000000001');
  formData.set('idempotencyKey', '90000000-0000-4000-8000-000000000001');
  formData.set('summary', 'A fictional matter summary used only for automated testing.');
  formData.set('jurisdiction', 'Synthetic City, Philippines');
  formData.set('urgency', 'time_sensitive');
  formData.set('missingInformation', 'Exact date of fictional event');
  formData.set(
    'parties',
    JSON.stringify([
      {
        contactType: 'organization',
        displayName: 'Synthetic Adverse Organization',
        email: '',
        phone: '',
        alias: 'Synthetic Adverse Org',
        proposedRole: 'adverse_party',
        isAdverse: true,
        relationshipNote: 'Fictional organization for testing.',
      },
    ]),
  );
  return formData;
}

function makeContext(role: MembershipRole): FirmContext {
  return {
    userId: '10000000-0000-4000-8000-000000000001',
    userEmail: 'synthetic.staff@example.test',
    profile: {
      id: '10000000-0000-4000-8000-000000000001',
      display_name: 'Synthetic Office Staff',
    },
    firm: {
      id: '20000000-0000-4000-8000-000000000001',
      name: 'Synthetic Law Office',
      slug: 'synthetic-law-office',
      status: 'active',
    },
    membership: {
      id: '40000000-0000-4000-8000-000000000001',
      firm_id: '20000000-0000-4000-8000-000000000001',
      user_id: '10000000-0000-4000-8000-000000000001',
      role,
      workspace_profile: 'role_default',
      status: 'active',
      created_at: '2026-07-20T00:00:00.000Z',
    },
  };
}
