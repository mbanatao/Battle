import { randomUUID } from 'node:crypto';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { z } from 'zod';
import { Button } from '@/components/ui/button';
import { IntakeConversionForm } from '@/components/intake/IntakeConversionForm';
import { PageHeader } from '@/components/dashboard/PageHeader';
import { requireFirmContext } from '@/lib/auth/current-firm';
import { createClient } from '@/lib/supabase/server';
import type { IntakeRow, InquiryRow } from '@/types/domain';
import { createIntakeFromInquiryAction } from './actions';

interface InquiryDetailRow extends InquiryRow {
  consent_at: string;
  assigned_to: string | null;
  updated_at: string;
}

const identifierSchema = z.string().uuid();

export default async function InquiryDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;

  if (!identifierSchema.safeParse(id).success) {
    notFound();
  }

  const context = await requireFirmContext();
  const supabase = await createClient();
  const [inquiryResult, intakeResult] = await Promise.all([
    supabase
      .from('inquiries')
      .select(
        'id, firm_id, public_reference, full_name, email, phone, preferred_contact, subject, message, consent_at, consent_version, status, assigned_to, created_at, updated_at',
      )
      .eq('id', id)
      .eq('firm_id', context.firm.id)
      .maybeSingle(),
    supabase
      .from('intakes')
      .select(
        'id, firm_id, source_inquiry_id, intake_reference, prospective_client_contact_id, summary, jurisdiction, urgency, status, owner_user_id, owner_display_name, missing_information, source_channel, row_version, created_at, updated_at',
      )
      .eq('source_inquiry_id', id)
      .eq('firm_id', context.firm.id)
      .maybeSingle(),
  ]);

  if (inquiryResult.error) {
    console.error('Inquiry detail query failed', { databaseCode: inquiryResult.error.code });
    return <SafeErrorPanel />;
  }

  if (!inquiryResult.data) {
    notFound();
  }

  if (intakeResult.error) {
    console.error('Inquiry intake-link query failed', { databaseCode: intakeResult.error.code });
    return <SafeErrorPanel />;
  }

  const inquiry = inquiryResult.data as InquiryDetailRow;
  const intake = intakeResult.data as IntakeRow | null;
  const ownerName =
    context.profile.display_name?.trim() || context.userEmail || 'Signed-in office staff';

  return (
    <div className="mx-auto max-w-6xl">
      <PageHeader
        eyebrow="Inquiry review"
        title={inquiry.subject}
        description="Review the immutable first-contact record, then create one structured internal intake without changing what the visitor originally submitted."
      />

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_19rem]">
        <section className="border border-border bg-card p-5 md:p-7" aria-labelledby="original-inquiry">
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-primary">
            Original public submission
          </p>
          <h2 id="original-inquiry" className="mt-3 text-2xl font-semibold">
            {inquiry.full_name}
          </h2>
          <dl className="mt-6 grid gap-5 text-sm sm:grid-cols-2">
            <Detail label="Public reference" value={inquiry.public_reference} mono />
            <Detail label="Received" value={new Date(inquiry.created_at).toLocaleString()} />
            <Detail label="Email" value={inquiry.email} />
            <Detail label="Phone" value={inquiry.phone || 'Not supplied'} />
            <Detail label="Preferred contact" value={inquiry.preferred_contact} />
            <Detail label="Inquiry status" value={formatLabel(inquiry.status)} />
            <Detail label="Consent record" value={inquiry.consent_version} mono />
            <Detail label="Consent time" value={new Date(inquiry.consent_at).toLocaleString()} />
          </dl>
          <div className="mt-6 border-t border-border pt-6">
            <p className="text-sm font-medium">Original message</p>
            <p className="mt-3 whitespace-pre-wrap text-sm leading-7 text-muted-foreground">
              {inquiry.message}
            </p>
          </div>
        </section>

        <aside className="border border-border bg-card p-5">
          <p className="text-sm font-semibold">Record guardrails</p>
          <ul className="mt-4 space-y-3 text-sm leading-6 text-muted-foreground">
            <li>The original submission cannot be edited.</li>
            <li>The internal intake gets a separate reference.</li>
            <li>Conflict review is still required.</li>
            <li>No attorney-client relationship is created here.</li>
          </ul>
        </aside>
      </div>

      <div className="mt-8">
        {intake ? (
          <section className="border border-emerald-500/40 bg-emerald-500/10 p-6">
            <p className="text-sm font-semibold uppercase tracking-[0.18em] text-emerald-200">
              Structured intake linked
            </p>
            <p className="mt-3 font-mono text-2xl font-semibold tracking-wide">
              {intake.intake_reference}
            </p>
            <p className="mt-3 text-sm leading-6 text-emerald-50/80">
              Owned by {intake.owner_display_name}. The public inquiry remains preserved under{' '}
              {inquiry.public_reference}.
            </p>
            <Button asChild className="mt-5" size="lg">
              <Link href={`/dashboard/intakes/${intake.id}`}>Open intake record</Link>
            </Button>
          </section>
        ) : (
          <IntakeConversionForm
            action={createIntakeFromInquiryAction}
            idempotencyKey={randomUUID()}
            inquiryId={inquiry.id}
            inquiryMessage={inquiry.message}
            ownerName={ownerName}
            prospectName={inquiry.full_name}
          />
        )}
      </div>
    </div>
  );
}

function Detail({ label, value, mono = false }: { label: string; value: string; mono?: boolean }) {
  return (
    <div>
      <dt className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">{label}</dt>
      <dd className={`mt-2 break-words ${mono ? 'font-mono text-xs' : ''}`}>{value}</dd>
    </div>
  );
}

function SafeErrorPanel() {
  return (
    <div className="border border-destructive/40 bg-destructive/10 p-5 text-sm text-destructive" role="alert">
      This inquiry could not be loaded safely. Refresh or ask the office administrator for help.
    </div>
  );
}

function formatLabel(value: string) {
  return value.replaceAll('_', ' ');
}
