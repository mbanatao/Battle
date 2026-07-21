/**
 * Microsoft Graph integration boundary (EPIC-021).
 *
 * This adapter is intentionally fail-closed until real OAuth, encrypted token
 * storage, refresh, revocation, provider requests, and verification are built.
 * It must never manufacture calendar connections or event identifiers.
 */

export interface CalendarEventPayload {
  subject: string;
  start: Date;
  end: Date;
  location?: string;
  attendees?: string[];
}

const NOT_LIVE_MESSAGE =
  'Microsoft calendar integration is not live. No external calendar action was performed.';

export class MicrosoftGraphService {
  constructor(_userId: string) {}

  async getAuthorizationUrl(_redirectUri: string): Promise<string> {
    throw new Error(NOT_LIVE_MESSAGE);
  }

  async exchangeCodeForToken(_code: string, _firmId: string): Promise<boolean> {
    throw new Error(NOT_LIVE_MESSAGE);
  }

  async createEvent(_event: CalendarEventPayload): Promise<string> {
    throw new Error(NOT_LIVE_MESSAGE);
  }
}
