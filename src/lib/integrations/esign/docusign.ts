/**
 * DocuSign API Integration (EPIC-025)
 * Handles envelope creation and status webhooks for e-signatures.
 */

import { createClient } from '@/lib/supabase/server';

export interface Signer {
  name: string;
  email: string;
  role: string;
}

type SignatureStatus = 'draft' | 'sent' | 'delivered' | 'completed' | 'declined' | 'voided';

const SIGNATURE_STATUSES = new Set<SignatureStatus>([
  'draft',
  'sent',
  'delivered',
  'completed',
  'declined',
  'voided',
]);

function isSignatureStatus(status: string): status is SignatureStatus {
  return SIGNATURE_STATUSES.has(status as SignatureStatus);
}

export class DocuSignService {
  private firmId: string;

  constructor(firmId: string) {
    this.firmId = firmId;
  }

  async sendForSignature(documentVersionId: string, signers: Signer[], userId: string, matterId: string): Promise<string> {
    console.log(`[DocuSign] Mock sending doc ${documentVersionId} to ${signers.length} signers.`);

    const supabase = await createClient();
    const mockEnvelopeId = `env_${Math.random().toString(36).substring(7)}`;

    const { error } = await supabase.from('signature_requests').insert({
      firm_id: this.firmId,
      matter_id: matterId,
      document_version_id: documentVersionId,
      provider: 'docusign',
      provider_envelope_id: mockEnvelopeId,
      status: 'sent',
      signers,
      requested_by: userId,
    });

    if (error) throw error;
    return mockEnvelopeId;
  }

  async handleWebhook(envelopeId: string, status: string): Promise<void> {
    console.log(`[DocuSign] Mock webhook received for ${envelopeId}: ${status}`);
    if (!isSignatureStatus(status)) {
      throw new Error(`Unsupported DocuSign status: ${status}`);
    }

    const supabase = await createClient();
    const { error } = await supabase
      .from('signature_requests')
      .update({ status })
      .eq('firm_id', this.firmId)
      .eq('provider_envelope_id', envelopeId);

    if (error) throw error;
  }
}
