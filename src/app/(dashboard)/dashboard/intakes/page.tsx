import Link from 'next/link';
import { EmptyPanel } from '@/components/dashboard/EmptyPanel';
import { PageHeader } from '@/components/dashboard/PageHeader';
import { requireFirmContext } from '@/lib/auth/current-firm';
import { createClient } from '@/lib/supabase/server';
import type { ContactRow, IntakeRow } from '@/types/domain';

const pageSize = 50;

export default async function IntakesPage({
  searchParams,
}: {
  searchParams: Promise<{ page?: string }>;
}) {
  const { page: pageValue } = await searchParams;
  const parsedPage = Number.parseInt(pageValue ?? '1', 10);
  const page = Number.isFinite(parsedPage) && parsedPage > 0 ? Math.min(parsedPage, 1000) : 1;
  const context = await requireFirmContext();
  const supabase = await createClient();
  const from = (page - 1) * pageSize;
  const to = from + pageSize - 1;
  const { data, error, count } = await supabase
    .from('intakes')
    .select(
      'id, firm_id, source_inquiry_id, intake_reference, prospective_client_contact_id, summary, jurisdiction, urgency, status, owner_user_id, owner_display_name, missing_information, source_channel, row_version, created_at, updated_at',
      { count: 'exact' },
    )
    .eq('firm_id', context.firm.id)
    .order('created_at', { ascending: false })
    .range(from, to);

  if (error) {
    console.error('Intake list query failed', { databaseCode: error.code });
  }

  const rows = (data ?? []) as IntakeRow[];
  const prospectIds = [...new Set(rows.map((row) => row.prospective_client_contact_id))];
  const contactsResult = prospectIds.length
    ? await supabase
        .from('contacts')
        .select('id, firm_id, contact_type, display_name, email, phone, created_at')
        .eq('firm_id', context.firm.id)
        .in('id', prospectIds)
    : { data: [], error: null };
  const contacts = new Map(
    ((contactsResult.data ?? []) as ContactRow[]).map((contact) => [contact.id, contact]),
  );
  const hasError = Boolean(error || contactsResult.error);
  const hasPrevious = page > 1;
  const hasNext = typeof count === 'number' && to + 1 < count;

  return (
    <div className="mx-auto max-w-7xl">
      <PageHeader
        eyebrow="Structured intake"
        title="Intakes"
        description="Internal prospective-client records keep their own reference while preserving the original public inquiry and its consent record."
      />

      {hasError ? (
        <div className="border border-destructive/40 bg-destructive/10 p-5 text-sm text-destructive" role="alert">
          Some intake information could not be loaded safely. No access was widened.
        </div>
      ) : rows.length === 0 ? (
        <EmptyPanel
          title="No structured intakes yet"
          description="Open an inquiry and complete the guided conversion to create the first internal intake record."
        />
      ) : (
        <>
          <div className="overflow-hidden border border-border">
            <div className="overflow-x-auto">
              <table className="w-full min-w-[58rem] text-left text-sm">
                <thead className="bg-muted/50 text-xs uppercase tracking-wide text-muted-foreground">
                  <tr>
                    <th className="px-5 py-3">Intake</th>
                    <th className="px-5 py-3">Prospective client</th>
                    <th className="px-5 py-3">Urgency</th>
                    <th className="px-5 py-3">Status</th>
                    <th className="px-5 py-3">Owner</th>
                    <th className="px-5 py-3">Created</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border bg-card">
                  {rows.map((row) => (
                    <tr key={row.id} className="align-top">
                      <td className="px-5 py-4">
                        <Link
                          href={`/dashboard/intakes/${row.id}`}
                          className="font-mono text-xs font-semibold text-primary underline-offset-4 hover:underline"
                        >
                          {row.intake_reference}
                        </Link>
                        <p className="mt-2 max-w-sm line-clamp-2 text-xs leading-5 text-muted-foreground">
                          {row.summary}
                        </p>
                      </td>
                      <td className="px-5 py-4 font-medium">
                        {contacts.get(row.prospective_client_contact_id)?.display_name ??
                          'Prospective client'}
                      </td>
                      <td className="px-5 py-4 capitalize">
                        {formatLabel(row.urgency)}
                      </td>
                      <td className="px-5 py-4 capitalize">{formatLabel(row.status)}</td>
                      <td className="px-5 py-4">{row.owner_display_name}</td>
                      <td className="whitespace-nowrap px-5 py-4 text-muted-foreground">
                        {new Date(row.created_at).toLocaleString()}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <nav className="mt-6 flex items-center justify-between" aria-label="Intake pages">
            {hasPrevious ? (
              <Link
                href={`/dashboard/intakes?page=${page - 1}`}
                className="border border-border bg-card px-4 py-2 text-sm hover:bg-accent"
              >
                Previous
              </Link>
            ) : (
              <span />
            )}
            <p className="text-sm text-muted-foreground">Page {page}</p>
            {hasNext ? (
              <Link
                href={`/dashboard/intakes?page=${page + 1}`}
                className="border border-border bg-card px-4 py-2 text-sm hover:bg-accent"
              >
                Next
              </Link>
            ) : (
              <span />
            )}
          </nav>
        </>
      )}
    </div>
  );
}

function formatLabel(value: string) {
  return value.replaceAll('_', ' ');
}
