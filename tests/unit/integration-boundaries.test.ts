import { describe, expect, it } from 'vitest';
import { MicrosoftGraphService } from '@/lib/integrations/calendar/graph';
import { DocuSignService } from '@/lib/integrations/esign/docusign';

describe('external integration boundaries', () => {
  it('never manufactures a Microsoft Graph authorization or event result', async () => {
    const graph = new MicrosoftGraphService('00000000-0000-0000-0000-000000000001');

    await expect(graph.getAuthorizationUrl('https://example.test/callback')).rejects.toThrow(
      /not live/i,
    );
    await expect(graph.exchangeCodeForToken('code', '00000000-0000-0000-0000-000000000002')).rejects.toThrow(
      /not live/i,
    );
    await expect(graph.createEvent({
      subject: 'Synthetic hearing',
      start: new Date('2026-07-21T09:00:00Z'),
      end: new Date('2026-07-21T10:00:00Z'),
    })).rejects.toThrow(/not live/i);
  });

  it('never manufactures a DocuSign envelope or webhook result', async () => {
    const docusign = new DocuSignService('00000000-0000-0000-0000-000000000002');

    await expect(docusign.sendForSignature(
      '00000000-0000-0000-0000-000000000003',
      [{ name: 'Synthetic Signer', email: 'signer@example.test', role: 'Signer' }],
      '00000000-0000-0000-0000-000000000001',
      '00000000-0000-0000-0000-000000000004',
    )).rejects.toThrow(/not live/i);

    await expect(docusign.handleWebhook('MOCK-envelope', 'completed')).rejects.toThrow(/not live/i);
  });
});
