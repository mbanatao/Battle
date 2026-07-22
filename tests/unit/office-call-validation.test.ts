import { describe, expect, it } from 'vitest';
import {
  formatOfficeCallStatus,
  isOpenOfficeCall,
  RecordOfficeCallSchema,
  UpdateOfficeCallSchema,
} from '@/lib/validation/office-call';

const validCall = {
  callerName: 'Synthetic Caller',
  phone: '+63 917 000 0000',
  email: 'caller@example.test',
  subject: 'Consultation follow-up',
  message: 'Please return the call regarding the requested consultation time.',
  priority: 'normal' as const,
  callbackNeeded: false,
  receivedAt: '2026-07-23T08:00:00.000Z',
};

describe('office call validation', () => {
  it('accepts a simple office message without a callback', () => {
    expect(RecordOfficeCallSchema.parse(validCall)).toMatchObject({
      callerName: 'Synthetic Caller',
      callbackNeeded: false,
    });
  });

  it('requires a named owner and due time when a callback is requested', () => {
    const result = RecordOfficeCallSchema.safeParse({
      ...validCall,
      callbackNeeded: true,
    });

    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.error.issues.map((issue) => issue.path[0])).toEqual(
        expect.arrayContaining(['callbackFor', 'callbackDueAt']),
      );
    }
  });

  it('accepts complete callback details', () => {
    expect(RecordOfficeCallSchema.safeParse({
      ...validCall,
      priority: 'urgent',
      callbackNeeded: true,
      callbackFor: 'Atty. Batalla',
      callbackDueAt: '2026-07-23T09:00:00.000Z',
    }).success).toBe(true);
  });

  it('rejects an invalid optional email address', () => {
    expect(RecordOfficeCallSchema.safeParse({
      ...validCall,
      email: 'not-an-email',
    }).success).toBe(false);
  });

  it('requires callback details when an existing call is routed for callback', () => {
    expect(UpdateOfficeCallSchema.safeParse({
      callId: '10000000-0000-0000-0000-000000000001',
      status: 'callback_needed',
    }).success).toBe(false);

    expect(UpdateOfficeCallSchema.safeParse({
      callId: '10000000-0000-0000-0000-000000000001',
      status: 'completed',
      note: 'Synthetic callback completed.',
    }).success).toBe(true);
  });

  it('formats status labels and distinguishes open records', () => {
    expect(formatOfficeCallStatus('callback_needed')).toBe('Callback needed');
    expect(formatOfficeCallStatus('no_action')).toBe('No action needed');
    expect(isOpenOfficeCall('new')).toBe(true);
    expect(isOpenOfficeCall('callback_needed')).toBe(true);
    expect(isOpenOfficeCall('completed')).toBe(false);
  });
});
