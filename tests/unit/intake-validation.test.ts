import { describe, expect, it } from 'vitest';
import {
  createIntakeSchema,
  parseCreateIntakeFormData,
  toRpcIntakeParty,
} from '@/lib/validation/intakes';

const validInput = {
  inquiryId: '30000000-0000-4000-8000-000000000001',
  idempotencyKey: '90000000-0000-4000-8000-000000000001',
  summary: 'A fictional matter summary used only for automated testing.',
  jurisdiction: 'Synthetic City, Philippines',
  urgency: 'time_sensitive' as const,
  missingInformation: ['Exact date of fictional event'],
  parties: [
    {
      contactType: 'organization' as const,
      displayName: 'Synthetic Adverse Organization',
      email: '',
      phone: '',
      alias: 'Synthetic Adverse Org',
      proposedRole: 'adverse_party',
      isAdverse: true,
      relationshipNote: 'Fictional organization for automated testing.',
    },
  ],
};

describe('structured intake validation', () => {
  it('accepts structured parties, missing information and a bounded office summary', () => {
    expect(createIntakeSchema.parse(validInput)).toEqual(validInput);
  });

  it('rejects malformed party JSON without throwing from the form parser', () => {
    const formData = makeFormData();
    formData.set('parties', '{not-json');

    const result = parseCreateIntakeFormData(formData);

    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.error.flatten().fieldErrors.parties).toBeDefined();
    }
  });

  it('splits one missing-information item per non-empty line', () => {
    const formData = makeFormData();
    formData.set('missingInformation', 'Exact event date\n\nFull adverse-party name  ');

    const result = parseCreateIntakeFormData(formData);

    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.missingInformation).toEqual([
        'Exact event date',
        'Full adverse-party name',
      ]);
    }
  });

  it('rejects more than twenty parties and unsafe one-character aliases', () => {
    const tooManyParties = Array.from({ length: 21 }, (_, index) => ({
      ...validInput.parties[0],
      displayName: `Synthetic Party ${index}`,
    }));

    expect(
      createIntakeSchema.safeParse({ ...validInput, parties: tooManyParties }).success,
    ).toBe(false);
    expect(
      createIntakeSchema.safeParse({
        ...validInput,
        parties: [{ ...validInput.parties[0], alias: 'X' }],
      }).success,
    ).toBe(false);
  });

  it('maps browser party fields to the strict database RPC shape', () => {
    expect(toRpcIntakeParty(validInput.parties[0])).toEqual({
      contact_type: 'organization',
      display_name: 'Synthetic Adverse Organization',
      email: null,
      phone: null,
      alias: 'Synthetic Adverse Org',
      proposed_role: 'adverse_party',
      is_adverse: true,
      relationship_note: 'Fictional organization for automated testing.',
    });
  });
});

function makeFormData() {
  const formData = new FormData();
  formData.set('inquiryId', validInput.inquiryId);
  formData.set('idempotencyKey', validInput.idempotencyKey);
  formData.set('summary', validInput.summary);
  formData.set('jurisdiction', validInput.jurisdiction);
  formData.set('urgency', validInput.urgency);
  formData.set('missingInformation', validInput.missingInformation.join('\n'));
  formData.set('parties', JSON.stringify(validInput.parties));
  return formData;
}
