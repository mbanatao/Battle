import { notFound } from 'next/navigation';
import { PageHeader } from '@/components/dashboard/PageHeader';
import { requireFirmContext } from '@/lib/auth/current-firm';
import { createClient } from '@/lib/supabase/server';
import { ScheduleConsultationForm } from './ScheduleConsultationForm';

type Profile = { display_name: string | null };

type LawyerRow = {
  user_id: string;
  profiles: Profile | Profile[] | null;
};

function firstRelated<T>(value: T | T[] | null | undefined): T | null {
  if (Array.isArray(value)) return value[0] ?? null;
  return value ?? null;
}

export default async function ScheduleConsultationPage({ params }: { params: { id: string } }) {
  const context = await requireFirmContext();
  const supabase = await createClient();

  const { data: intake } = await supabase
    .from('intakes')
    .select('*, inquiries(*)')
    .eq('firm_id', context.firm.id)
    .eq('id', params.id)
    .single();

  if (!intake) notFound();

  if (intake.status === 'pending' || intake.status === 'conflict_review') {
    return (
      <div className="space-y-6">
        <PageHeader
          eyebrow="Schedule"
          title="Consultation Blocked"
          description="Complete and clear the conflict review before scheduling this consultation."
        />
        <div className="rounded border-l-4 border-destructive bg-destructive/10 p-4">
          <p className="text-sm font-medium text-destructive">
            Conflict check has not been cleared for this intake. You must complete the conflict review first.
          </p>
        </div>
      </div>
    );
  }

  const { data: lawyersData } = await supabase
    .from('firm_memberships')
    .select('user_id, profiles(display_name)')
    .eq('firm_id', context.firm.id)
    .in('role', ['managing_partner', 'partner', 'associate'])
    .eq('status', 'active');

  const { data: consultation } = await supabase
    .from('consultations')
    .select('*, profiles(display_name)')
    .eq('firm_id', context.firm.id)
    .eq('intake_id', intake.id)
    .maybeSingle();

  const lawyers = ((lawyersData ?? []) as unknown as LawyerRow[]).map((lawyer) => ({
    user_id: lawyer.user_id,
    profiles: firstRelated(lawyer.profiles),
  }));
  const assignedLawyer = firstRelated((consultation?.profiles ?? null) as Profile | Profile[] | null);

  return (
    <div className="space-y-8">
      <PageHeader
        eyebrow="Consultation"
        title={`Schedule for ${intake.intake_reference}`}
        description="Book a consultation for the cleared intake."
      />

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div className="space-y-6">
          <div className="rounded-lg border border-border bg-card p-6 shadow-sm">
            <h3 className="mb-4 text-lg font-semibold">Consultation Details</h3>
            {consultation ? (
              <div className="space-y-4 text-sm">
                <div>
                  <span className="font-medium text-muted-foreground">Status:</span>
                  <span className="ml-2 capitalize">{consultation.status.replace('_', ' ')}</span>
                </div>
                <div>
                  <span className="font-medium text-muted-foreground">Assigned Lawyer:</span>
                  <span className="ml-2">{assignedLawyer?.display_name || consultation.assigned_lawyer_id}</span>
                </div>
                <div>
                  <span className="font-medium text-muted-foreground">Date & Time:</span>
                  <span className="ml-2">{new Date(consultation.scheduled_start).toLocaleString()}</span>
                </div>
                <div>
                  <span className="font-medium text-muted-foreground">Duration:</span>
                  <span className="ml-2">{consultation.duration_minutes} minutes</span>
                </div>
                <div>
                  <span className="font-medium text-muted-foreground">Location:</span>
                  <span className="ml-2">{consultation.location}</span>
                </div>
              </div>
            ) : (
              <ScheduleConsultationForm intakeId={intake.id} lawyers={lawyers} />
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
