/**
 * Microsoft Graph API Integration (EPIC-021)
 * Handles OAuth token exchange and basic calendar operations for Office 365.
 */

import { createClient } from '@/lib/supabase/server';

export interface CalendarEventPayload {
  subject: string;
  start: Date;
  end: Date;
  location?: string;
  attendees?: string[];
}

export class MicrosoftGraphService {
  private userId: string;

  constructor(userId: string) {
    this.userId = userId;
  }

  /**
   * MOCK IMPLEMENTATION: Initiates OAuth flow
   */
  async getAuthorizationUrl(redirectUri: string): Promise<string> {
    const tenant = 'common';
    const clientId = process.env.MS_GRAPH_CLIENT_ID || 'mock_client_id';
    return `https://login.microsoftonline.com/${tenant}/oauth2/v2.0/authorize?client_id=${clientId}&response_type=code&redirect_uri=${redirectUri}&scope=offline_access%20Calendars.ReadWrite`;
  }

  /**
   * MOCK IMPLEMENTATION: Exchange code for token and save securely
   */
  async exchangeCodeForToken(code: string, firmId: string): Promise<boolean> {
    const supabase = await createClient();
    // In reality, we'd exchange code for token here, and encrypt it before saving.
    
    await supabase.from('calendar_connections').upsert({
      firm_id: firmId,
      user_id: this.userId,
      provider: 'microsoft_graph',
      provider_account_id: 'mock_user@domain.com',
      sync_status: 'active',
      last_synced_at: new Date().toISOString()
    }, { onConflict: 'firm_id,user_id,provider' });
    
    return true;
  }

  /**
   * MOCK IMPLEMENTATION: Sync an event to the MS Graph calendar
   */
  async createEvent(event: CalendarEventPayload): Promise<string> {
    console.log('[MS Graph] Mock creating event:', event.subject);
    return `graph_event_${Math.random().toString(36).substring(7)}`;
  }
}
