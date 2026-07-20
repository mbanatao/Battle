import Link from 'next/link';
import { notFound } from 'next/navigation';
import { PageHeader } from '@/components/dashboard/PageHeader';
import { requireFirmContext } from '@/lib/auth/current-firm';
import { createClient } from '@/lib/supabase/server';
import { ConvertMatterForm } from './ConvertMatterForm';
import { CreateEngagementForm } from './CreateEngagementForm';

type IntakeParty = {
  contact_id: string;
  is_adverse: boolean;
  contacts: { display_name: string | null }[] | null;
};

type LawyerMembership = {
  user_id: string;
  profiles: { display_name: string | null }[] | null;
};

export default async function EngagementPage({ params }: { params: { id: string } }) {
  const context = await requireFirmContext();
  const supabase = await createClient();

  const { data: intake } = await supabase
    .from('intakes')
    .select('*, inquiries(*), parties:intake_parties(*, contacts(display_name))')
    .eq('firm_id', context.firm.id)
    .eq('id', params.id)
    .single();

  if (!intake) notFound();

  const isConverted = intake.status === 'converted';

  const { data: engagement } = await supabase
    .from('engagements')
    .select('*')
    .eq('firm_id', context.firm.id)
    .eq('intake_id', intake.id)
    .maybeSingle();

  const { data: conversion } = await supabase
    .from('intake_conversions')
    .select('matter_id')
    .eq('firm_id', context.firm.id)
    .eq('intake_id', intake.id)
    .maybeSingle();

  const { data: lawyerMembershipsData } = await supabase
    .from('firm_memberships')
    .select('user_id, profiles(display_name)')
    .eq('firm_id', context.firm.id)
    .in('role', ['managing_partner', 'partner', 'associate'])
    .eq('status', 'active');

  const parties = (intake.parties ?? []) as IntakeParty[];
  const clients = parties
    .filter((party) => !party.is_adverse)
    .map((party) => ({
      contact_id: party.contact_id,
      display_name: party.contacts?.[0]?.display_name ?? null,
    }));

  const lawyerMemberships = (lawyerMembershipsData ?? []) as LawyerMembership[];
  const lawyers = lawyerMemberships.map((membership) => ({
    user_id: membership.user_id,
    profiles: membership.profiles?.[0] ?? null,
  }));

  const inquiry = Array.isArray(intake.inquiries) ? intake.inquiries[0] : intake.inquiries;

  return (
    <div className="space-y-8">
      <PageHeader
        eyebrow="Engagement"
        title={`Engagement for ${intake.intake_reference}`}
        description="Draft engagement terms and convert this intake into an active matter."
      />

      {isConverted && conversion && (
        <div className="rounded border-l-4 border-emerald-500 bg-emerald-50 p-4">
          <p className="text-sm font-medium text-emerald-800">
            This intake has been successfully converted into an active matter.
          </p>
          <Link href={`/dashboard/matters/${conversion.matter_id}`} className="mt-2 inline-block text-sm font-bold text-emerald-900 underline">
            Go to Matter Workspace
          </Link>
        </div>
      )}

      {!isConverted && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          <div className="space-y-6">
            <div className="rounded-lg border border-border bg-card p-6 shadow-sm">
              <h3 className="mb-4 text-lg font-semibold">1. Draft Engagement</h3>
              {engagement ? (
                <div className="space-y-4 text-sm">
                  <div><span className="font-semibold text-muted-foreground">Type:</span> {engagement.engagement_type}</div>
                  <div><span className="font-semibold text-muted-foreground">Scope:</span> <span className="mt-1 block rounded bg-muted/50 p-2 whitespace-pre-wrap">{engagement.scope_of_work}</span></div>
                  <div><span className="font-semibold text-muted-foreground">Status:</span> {engagement.status.toUpperCase()}</div>
                </div>
              ) : (
                <CreateEngagementForm intakeId={intake.id} />
              )}
            </div>
          </div>

          <div className="space-y-6">
            <div className="rounded-lg border border-border bg-card p-6 shadow-sm">
              <h3 className="mb-4 text-lg font-semibold">2. Convert to Matter</h3>
              {engagement ? (
                <ConvertMatterForm
                  intakeId={intake.id}
                  lawyers={lawyers}
                  clients={clients}
                  defaultTitle={inquiry?.subject || ''}
                />
              ) : (
                <p className="text-sm text-muted-foreground">Please draft the engagement scope before opening the matter.</p>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
