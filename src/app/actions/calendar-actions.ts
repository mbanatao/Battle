'use server';

import { revalidatePath } from 'next/cache';
import { createClient } from '@/lib/supabase/server';

const NOT_LIVE_MESSAGE =
  'Microsoft calendar is not connected to a live provider. No calendar connection or event was created.';

export async function getCalendarAuthUrl() {
  return { ok: false, url: '', message: NOT_LIVE_MESSAGE };
}

export async function connectCalendar() {
  return { ok: false, message: NOT_LIVE_MESSAGE };
}

export async function disconnectCalendar() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { ok: false, message: 'Not authenticated' };

  const { error } = await supabase
    .from('calendar_connections')
    .delete()
    .eq('user_id', user.id)
    .eq('provider', 'microsoft_graph');

  if (error) {
    return { ok: false, message: 'Failed to remove the calendar connection record.' };
  }

  revalidatePath('/dashboard/settings/calendar');
  return { ok: true };
}
