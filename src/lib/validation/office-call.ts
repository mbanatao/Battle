import { z } from 'zod';

export const officeCallStatuses = [
  'new',
  'callback_needed',
  'completed',
  'no_action',
] as const;

export const officeCallPriorities = ['normal', 'urgent'] as const;

export type OfficeCallStatus = (typeof officeCallStatuses)[number];
export type OfficeCallPriority = (typeof officeCallPriorities)[number];

const optionalEmail = z
  .string()
  .trim()
  .max(254)
  .optional()
  .transform((value) => value || undefined)
  .refine((value) => value === undefined || z.string().email().safeParse(value).success, {
    message: 'Enter a valid email address or leave it blank.',
  });

export const RecordOfficeCallSchema = z
  .object({
    callerName: z.string().trim().min(2).max(150),
    phone: z.string().trim().min(3).max(40),
    email: optionalEmail,
    subject: z.string().trim().min(2).max(200),
    message: z.string().trim().min(1).max(3000),
    priority: z.enum(officeCallPriorities),
    callbackNeeded: z.boolean(),
    callbackFor: z.string().trim().max(150).optional(),
    callbackDueAt: z.string().datetime().optional(),
    receivedAt: z.string().datetime(),
  })
  .superRefine((value, context) => {
    if (!value.callbackNeeded) return;

    if (!value.callbackFor || value.callbackFor.length < 2) {
      context.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['callbackFor'],
        message: 'Enter the person who should return the call.',
      });
    }

    if (!value.callbackDueAt) {
      context.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['callbackDueAt'],
        message: 'Choose when the callback is due.',
      });
    }
  });

export const UpdateOfficeCallSchema = z
  .object({
    callId: z.string().uuid(),
    status: z.enum(['callback_needed', 'completed', 'no_action']),
    callbackFor: z.string().trim().max(150).optional(),
    callbackDueAt: z.string().datetime().optional(),
    note: z.string().trim().max(2000).optional(),
  })
  .superRefine((value, context) => {
    if (value.status !== 'callback_needed') return;

    if (!value.callbackFor || value.callbackFor.length < 2) {
      context.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['callbackFor'],
        message: 'Enter the person who should return the call.',
      });
    }

    if (!value.callbackDueAt) {
      context.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['callbackDueAt'],
        message: 'Choose when the callback is due.',
      });
    }
  });

export function formatOfficeCallStatus(status: OfficeCallStatus): string {
  const labels: Record<OfficeCallStatus, string> = {
    new: 'New message',
    callback_needed: 'Callback needed',
    completed: 'Completed',
    no_action: 'No action needed',
  };

  return labels[status];
}

export function isOpenOfficeCall(status: OfficeCallStatus): boolean {
  return status === 'new' || status === 'callback_needed';
}
