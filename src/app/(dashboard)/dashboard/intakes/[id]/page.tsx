import Link from 'next/link';
import { notFound } from 'next/navigation';
import { z } from 'zod';
import { Button } from '@/components/ui/button';
import { PageHeader } from '@/components/dashboard/PageHeader';
import { requireFirmContext } from '@/lib/auth/current-firm';
import { createClient } from '@/lib/supabase/server';
import type { ContactRow, IntakePartyRow, IntakeRow } from '@/types/domain';

interface LinkedInquiry {
  id: string;
  public_reference: string;
  consent_version: string;
  created_at: string;
}

interface ContactAliasRow {
  contact_id: string;
  alias: string;
}

const identifierSchema = z.string().uuid();

export default async function IntakeDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;

  if (!identifierSchema.safeParse(id).success) {
    notFound();
  }

  const context = await requireFirmContext();
  const supabase = await createClient();
  const intakeResult = await supabase
    .from('intakes')
    .select(
      'id, firm_id, source_inquiry_id, intake_reference, prospective_client_contact_id, summary, jurisdiction, urgency, status, owner_user_id, owner_display_name, missing_information, source_channel, row_version, created_at, updated_at',
    )
    .eq('id', id)
    .eq('firm_id', context.firm.id)
    .maybeSingle();

  if (intakeResult.error) {
    console.error('Intake detail query failed', { databaseCode: intakeResult.error.code });
    return <SafeErrorPanel />;
  }

  if (!intakeResult.data) {
    notFound();
  }

  const intake = intakeResult.data as IntakeRow;
  const [inquiryResult, partiesResult] = await Promise.all([
    supabase
      .from('inquiries')
      .select('id, public_reference, consent_version, created_at')
      .eq('id', intake.source_inquiry_id)
      .eq('firm_id', context.firm.id)
      .single(),
    supabase
      .from('intake_parties')
      .select(
        'id, firm_id, intake_id, contact_id, proposed_role, is_adverse, relationship_note, created_at',
      )
      .eq('intake_id', intake.id)
      .eq('firm_id', context.firm.id)
      .order('created_at'),
  ]);

  if (inquiryResult.error || partiesResult.error) {
    console.error('Intake linked-record query failed', {
      inquiryCode: inquiryResult.error?.code ?? null,
      partyCode: partiesResult.error?.code ?? null,
    });
    return <SafeErrorPanel />;
  }

  const inquiry = inquiryResult.data as LinkedInquiry;
  const parties = (partiesResult.data ?? []) as IntakePartyRow[];
  const contactIds = [
    ...new Set([intake.prospective_client_contact_id, ...parties.map((party) => party.contact_id)]),
  ];
  const [contactsResult, aliasesResult] = await Promise.all([
    supabase
      .from('contacts')
      .select('id, firm_id, contact_type, display_name, email, phone, created_at')
      .eq('firm_id', context.firm.id)
      .in('id', contactIds),
    supabase
      .from('contact_aliases')
      .select('contact_id, alias')
      .eq('firm_id', context.firm.id)
      .in('contact_id', contactIds)
      .order('alias'),
  ]);

  if (contactsResult.error || aliasesResult.error) {
    console.error('Intake contact query failed', {
      contactCode: contactsResult.error?.code ?? null,
      aliasCode: aliasesResult.error?.code ?? null,
    });
    return <SafeErrorPanel />;
  }

  const contacts = new Map(
    ((contactsResult.data ?? []) as ContactRow[]).map((contact) => [contact.id, contact]),
  );
  const aliases = new Map<string, string[]>();
  for (const row of (aliasesResult.data ?? []) as ContactAliasRow[]) {
    aliases.set(row.contact_id, [...(aliases.get(row.contact_id) ?? []), row.alias]);
  }
  const prospect = contacts.get(intake.prospective_client_contact_id);

  return (
    <div className="mx-auto max-w-6xl">
      <PageHeader
        eyebrow="Structured intake"
        title={intake.intake_reference}
        description="This internal record organizes the first-contact facts. It is not a matter number, conflict clearance or engagement approval."
      />

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_20rem]">
        <div className="space-y-6">
          <section className="border border-border bg-card p-5 md:p-7" aria-labelledby="intake-summary">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.18em] text-primary">
                  Prospective client
                </p>
                <h2 id="intake-summary" className="mt-3 text-2xl font-semibold">
                  {prospect?.display_name ?? 'Prospective client'}
                </h2>
              </div>
              <span className="border border-border bg-background px-3 py-1.5 text-sm capitalize">
                {formatLabel(intake.status)}
              </span>
            </div>
            <dl className="mt-6 grid gap-5 text-sm sm:grid-cols-2">
              <Detail label="Jurisdiction" value={intake.jurisdiction} />
              <Detail label="Urgency" value={formatLabel(intake.urgency)} />
              <Detail label="Owner" value={intake.owner_display_name} />
              <Detail label="Created" value={new Date(intake.created_at).toLocaleString()} />
              <Detail label="Email" value={prospect?.email || 'Not supplied'} />
              <Detail label="Phone" value={prospect?.phone || 'Not supplied'} />
            </dl>
            <div className="mt-6 border-t border-border pt-6">
              <p className="text-sm font-medium">Office matter summary</p>
              <p className="mt-3 whitespace-pre-wrap text-sm leading-7 text-muted-foreground">
                {intake.summary}
              </p>
            </div>
          </section>

          <section className="border border-border bg-card p-5 md:p-7" aria-labelledby="party-heading">
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-primary">
              Conflict-search preparation
            </p>
            <h2 id="party-heading" className="mt-3 text-2xl font-semibold">
              People and organizations
            </h2>
            <div className="mt-6 space-y-3">
              {parties.map((party) => {
                const contact = contacts.get(party.contact_id);
                return (
                  <article key={party.id} className="border border-border bg-background/40 p-4">
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div>
                        <p className="font-medium">{contact?.display_name ?? 'Recorded party'}</p>
                        <p className="mt-1 text-xs capitalize text-muted-foreground">
                          {contact?.contact_type ?? 'contact'} · {formatLabel(party.proposed_role)}
                        </p>
                        {aliases.get(party.contact_id)?.length ? (
                          <p className="mt-2 text-xs text-muted-foreground">
                            Alias or former name: {aliases.get(party.contact_id)?.join(', ')}
                          </p>
                        ) : null}
                        {contact?.email || contact?.phone ? (
                          <p className="mt-2 text-xs text-muted-foreground">
                            {[contact.email, contact.phone].filter(Boolean).join(' · ')}
                          </p>
                        ) : null}
                      </div>
                      <span
                        className={
                          party.is_adverse
                            ? 'border border-amber-500/50 bg-amber-500/10 px-2.5 py-1 text-xs text-amber-100'
                            : 'border border-border px-2.5 py-1 text-xs text-muted-foreground'
                        }
                      >
                        {party.is_adverse ? 'Potentially adverse' : 'Not marked adverse'}
                      </span>
                    </div>
                    {party.relationship_note ? (
                      <p className="mt-3 text-sm leading-6 text-muted-foreground">
                        {party.relationship_note}
                      </p>
                    ) : null}
                  </article>
                );
              })}
            </div>
          </section>
        </div>

        <aside className="space-y-6">
          <section className="border border-border bg-card p-5">
            <p className="text-sm font-semibold">Linked public inquiry</p>
            <p className="mt-3 font-mono text-xs text-primary">{inquiry.public_reference}</p>
            <p className="mt-2 text-xs leading-5 text-muted-foreground">
              Consent record: {inquiry.consent_version}
            </p>
            <Button asChild variant="outline" className="mt-4 w-full">
              <Link href={`/dashboard/inquiries/${inquiry.id}`}>View original submission</Link>
            </Button>
          </section>

          <section className="border border-border bg-card p-5">
            <p className="text-sm font-semibold">Missing information</p>
            {intake.missing_information.length ? (
              <ul className="mt-3 list-disc space-y-2 pl-5 text-sm leading-6 text-muted-foreground">
                {intake.missing_information.map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>
            ) : (
              <p className="mt-3 text-sm leading-6 text-muted-foreground">
                No missing-information items were recorded during conversion.
              </p>
            )}
          </section>

          <section className="border-l-4 border-primary bg-card p-5">
            <p className="font-medium">Next controlled step</p>
            <p className="mt-3 text-sm leading-6 text-muted-foreground">
              Staff must verify the party list and missing information before requesting conflict
              review. No automatic conflict conclusion has been made.
            </p>
          </section>
        </aside>
      </div>
    </div>
  );
}

function Detail({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <dt className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">{label}</dt>
      <dd className="mt-2 break-words capitalize">{value}</dd>
    </div>
  );
}

function SafeErrorPanel() {
  return (
    <div className="border border-destructive/40 bg-destructive/10 p-5 text-sm text-destructive" role="alert">
      This intake could not be loaded safely. Refresh or ask the office administrator for help.
    </div>
  );
}

function formatLabel(value: string) {
  return value.replaceAll('_', ' ');
}
