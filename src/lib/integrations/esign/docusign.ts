/**
 * DocuSign integration boundary (EPIC-025).
 *
 * This adapter is intentionally fail-closed until real provider requests,
 * webhook verification, signer identity, secret handling, executed-document
 * capture, retries, and revocation are implemented. It must never create a
 * convincing signature request without contacting DocuSign.
 */

export interface Signer {
  name: string;
  email: string;
  role: string;
}

const NOT_LIVE_MESSAGE =
  'DocuSign integration is not live. No signature request was sent.';

export class DocuSignService {
  constructor(_firmId: string) {}

  async sendForSignature(
    _documentVersionId: string,
    _signers: Signer[],
    _userId: string,
    _matterId: string,
  ): Promise<string> {
    throw new Error(NOT_LIVE_MESSAGE);
  }

  async handleWebhook(_envelopeId: string, _status: string): Promise<void> {
    throw new Error(NOT_LIVE_MESSAGE);
  }
}
