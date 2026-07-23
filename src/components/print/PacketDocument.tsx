import type { ReactNode } from 'react';
import { FIRM_ADDRESS_ONE_LINE, FIRM_IDENTITY } from '@/lib/firm/identity';
import { PrintPageButton } from './PrintPageButton';

export const DEFAULT_CONFIDENTIALITY =
  'CONFIDENTIAL — Attorney-Client Privileged / Attorney Work Product';

export interface PacketField {
  label: string;
  value: string;
}

export interface PacketTocEntry {
  id: string;
  label: string;
}

function escapeCssString(value: string): string {
  return value
    .replaceAll('\\', '\\\\')
    .replaceAll('"', '\\"')
    .replaceAll('\r', ' ')
    .replaceAll('\n', ' ');
}

/**
 * Shared print packet chrome for BatallaOS.
 *
 * Every packet gets: the verified office identity (single source of truth),
 * packet title, record identity, confidentiality marking, an optional table of
 * contents, generation/print timestamps, A4 print styling with a running
 * confidentiality footer and page numbering, and a preparer / reviewer /
 * decision-maker signature block. Authorship is shown separately from the
 * authorized decision. Content is passed as children in deterministic order and
 * is never silently truncated.
 */
export function PacketDocument({
  title,
  recordIdentity,
  confidentiality = DEFAULT_CONFIDENTIALITY,
  runningFooterIdentity,
  toc,
  preparer,
  reviewer,
  decisionMaker,
  generatedAt = new Date(),
  children,
}: {
  title: string;
  recordIdentity: PacketField[];
  confidentiality?: string;
  runningFooterIdentity: string;
  toc?: PacketTocEntry[];
  preparer?: string;
  reviewer?: string;
  decisionMaker?: string;
  generatedAt?: Date;
  children: ReactNode;
}) {
  const footerIdentity = escapeCssString(`${runningFooterIdentity} · CONFIDENTIAL`);
  const stamp = generatedAt.toLocaleString();

  return (
    <main className="packet mx-auto max-w-4xl bg-white p-8 text-black print:max-w-none print:p-0">
      <style>{`
        @media print {
          @page {
            size: A4;
            margin: 1.6cm 1.6cm 2.1cm;
            @bottom-left {
              content: "${footerIdentity}";
              border-top: 0.5pt solid #000;
              padding-top: 2mm;
              font-family: Arial, sans-serif;
              font-size: 8pt;
            }
            @bottom-right {
              content: "Page " counter(page) " of " counter(pages);
              border-top: 0.5pt solid #000;
              padding-top: 2mm;
              font-family: Arial, sans-serif;
              font-size: 8pt;
            }
          }
          .packet-section { break-inside: avoid; }
        }
      `}</style>

      <div className="mb-6 flex justify-end print:hidden">
        <PrintPageButton label="Print packet" />
      </div>

      <header className="border-b-2 border-black pb-4 text-center">
        <h1 className="text-2xl font-bold">{FIRM_IDENTITY.officialName}</h1>
        <p className="text-xs">{FIRM_ADDRESS_ONE_LINE}</p>
        <p className="text-xs">
          {FIRM_IDENTITY.landline.display} · {FIRM_IDENTITY.mobile.display} · {FIRM_IDENTITY.email}
        </p>
        <h2 className="mt-4 text-xl font-semibold">{title}</h2>
        <p className="mt-1 text-xs font-semibold uppercase tracking-wide text-red-700">
          {confidentiality}
        </p>
      </header>

      <section className="packet-section mt-6 grid grid-cols-2 gap-x-6 gap-y-2 border-b pb-4 text-sm">
        {recordIdentity.map((field) => (
          <div key={field.label}>
            <span className="font-semibold">{field.label}:</span> {field.value}
          </div>
        ))}
        <div>
          <span className="font-semibold">Generated / Printed:</span> {stamp}
        </div>
      </section>

      {toc && toc.length > 0 ? (
        <nav className="packet-section mt-6 border-b pb-4 text-sm" aria-label="Contents">
          <p className="font-semibold">Contents</p>
          <ol className="mt-2 list-decimal pl-6">
            {toc.map((entry) => (
              <li key={entry.id}>{entry.label}</li>
            ))}
          </ol>
        </nav>
      ) : null}

      {children}

      <footer className="mt-10 grid grid-cols-3 gap-8 text-sm">
        <div className="border-t border-black pt-2">
          Prepared by: {preparer ?? '__________________'}
        </div>
        <div className="border-t border-black pt-2">
          Reviewed by: {reviewer ?? '__________________'}
        </div>
        <div className="border-t border-black pt-2">
          Authorized decision-maker: {decisionMaker ?? '__________________'}
        </div>
      </footer>
    </main>
  );
}

/** Standard printable section wrapper with a numbered heading. */
export function PacketSection({
  index,
  heading,
  children,
}: {
  index: number;
  heading: string;
  children: ReactNode;
}) {
  return (
    <section className="packet-section mt-6">
      <h3 className="border-b border-black pb-1 text-lg font-semibold">
        {index}. {heading}
      </h3>
      <div className="mt-3 text-sm">{children}</div>
    </section>
  );
}
