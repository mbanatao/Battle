'use server';

import { createClient } from '@/lib/supabase/server';
import { MicrosoftGraphService } from '@/lib/integrations/calendar/graph';
import { revalidatePath } from 'next/cache';

export async function getCalendarAuthUrl() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { ok: false, url: '' };

  const msGraph = new MicrosoftGraphService(user.id);
  // Mock redirect URI
  const url = await msGraph.getAuthorizationUrl('http://localhost:3000/api/calendar/callback');
  return { ok: true, url };
}

export async function mockConnectCalendar() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { ok: false };

  const { data: membership } = await supabase
    .from('firm_memberships')
    .select('firm_id')
    .eq('user_id', user.id)
    .single();

  if (!membership) return { ok: false };

  const msGraph = new MicrosoftGraphService(user.id);
  // Simulating the callback exchange
  await msGraph.exchangeCodeForToken('mock_auth_code', membership.firm_id);
  
  revalidatePath('/dashboard/settings/calendar');
  return { ok: true };
}

export async function disconnectCalendar() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { ok: false };

  await supabase
    .from('calendar_connections')
    .delete()
    .eq('user_id', user.id)
    .eq('provider', 'microsoft_graph');

  revalidatePath('/dashboard/settings/calendar');
  return { ok: true };
}
