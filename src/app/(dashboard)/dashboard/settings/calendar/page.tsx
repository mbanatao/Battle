import { PageHeader } from '@/components/dashboard/PageHeader';
import { requireFirmContext } from '@/lib/auth/current-firm';
import { createClient } from '@/lib/supabase/server';
import { CalendarConnectionCard } from './CalendarConnectionCard';

export default async function CalendarSettingsPage() {
  await requireFirmContext();
  const supabase = await createClient();

  const { data: { user } } = await supabase.auth.getUser();
  if (!user) {
    throw new Error('Authenticated user not found.');
  }

  const { data: connection } = await supabase
    .from('calendar_connections')
    .select('*')
    .eq('user_id', user.id)
    .eq('provider', 'microsoft_graph')
    .maybeSingle();

  return (
    <div className="space-y-8">
      <PageHeader
        eyebrow="Settings"
        title="Calendar Integrations"
        description="Connect your external calendar to sync deadlines and hearings."
      />

      <div className="max-w-2xl">
        <div className="rounded-lg border border-border bg-card p-6 shadow-sm">
          <h3 className="mb-4 border-b pb-2 text-lg font-semibold">Microsoft Office 365</h3>
          <p className="mb-6 text-sm text-muted-foreground">
            Connecting your Microsoft account allows BatallaOS to automatically push case deadlines
            and firm events to your Outlook calendar.
          </p>

          <CalendarConnectionCard connection={connection} />
        </div>
      </div>
    </div>
  );
}
