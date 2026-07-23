import Link from 'next/link';
import { FileText, Printer } from 'lucide-react';
import { requireFirmContext } from '@/lib/auth/current-firm';
import { fetchDecisionQueue } from '@/lib/dashboard/decision-queue-data';

export const metadata = { title: 'Print Center' };

/**
 * Print Center — the executive's one place to preview and print complete
 * packets. Only packets that actually generate today are listed; planned
 * packets are not shown to office users (pilot mode).
 */
export default async function PrintCenterPage() {
  const context = await requireFirmContext();
  const decisions = await fetchDecisionQueue(context.firm.id);

  return (
    <div className="mx-auto max-w-4xl">
      <header>
        <p className="text-sm font-semibold uppercase tracking-[0.18em] text-primary">Print Center</p>
        <h1 className="mt-2 text-3xl font-semibold">Preview and print office packets</h1>
        <p className="mt-3 max-w-2xl text-sm leading-6 text-muted-foreground">
          Each packet uses the office letterhead, a confidentiality marking, the record identity, and a
          signature block that keeps the preparer separate from the authorized decision-maker.
        </p>
      </header>

      <div className="mt-8 grid gap-4">
        <article className="border border-border bg-card p-6">
          <div className="flex items-start justify-between gap-4">
            <div>
              <h2 className="text-xl font-semibold">Today&apos;s Decision Packet</h2>
              <p className="mt-2 text-sm leading-6 text-muted-foreground">
                Every intake now waiting for a conflict decision, ordered by urgency then wait time, on
                one printable sheet — with preparer, recommendation status and the next owner.
              </p>
              <p className="mt-2 text-sm font-medium">
                {decisions.length === 0
                  ? 'Nothing is waiting for a decision right now.'
                  : `${decisions.length} decision${decisions.length === 1 ? '' : 's'} waiting.`}
              </p>
            </div>
            <Printer className="h-6 w-6 shrink-0 text-secondary" aria-hidden="true" />
          </div>
          <Link
            href="/dashboard/print/today"
            className="mt-5 inline-flex items-center gap-2 border border-primary bg-primary px-4 py-2.5 text-sm font-semibold text-primary-foreground transition hover:bg-primary/90"
          >
            Open Today&apos;s Decision Packet
          </Link>
        </article>

        <article className="border border-border bg-card p-6">
          <div className="flex items-start justify-between gap-4">
            <div>
              <h2 className="text-xl font-semibold">Intake &amp; Conflict Packet</h2>
              <p className="mt-2 text-sm leading-6 text-muted-foreground">
                A complete packet for a single intake — submission, parties, the associate
                recommendation and the final decision. Open it from any item&apos;s{' '}
                <span className="font-medium">Print Packet</span> action on your home or below.
              </p>
            </div>
            <FileText className="h-6 w-6 shrink-0 text-secondary" aria-hidden="true" />
          </div>
          {decisions.length > 0 ? (
            <ul className="mt-4 grid gap-2">
              {decisions.map((item) => (
                <li key={item.intakeId}>
                  <Link
                    href={item.printHref}
                    className="inline-flex items-center gap-2 text-sm font-medium text-foreground underline-offset-4 hover:underline"
                  >
                    <Printer className="h-4 w-4" aria-hidden="true" />
                    {item.clientName} — {item.reference}
                  </Link>
                </li>
              ))}
            </ul>
          ) : null}
        </article>
      </div>
    </div>
  );
}
