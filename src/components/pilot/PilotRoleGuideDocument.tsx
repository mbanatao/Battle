import { PrintPageButton } from '@/components/print/PrintPageButton';
import type { PilotRoleGuide } from '@/lib/pilot/role-guides';

function GuideSection({
  number,
  title,
  children,
}: {
  number: string;
  title: string;
  children: React.ReactNode;
}) {
  return (
    <section className="border border-border bg-card p-5 md:p-6 print:border-black print:bg-white">
      <p className="text-xs font-semibold uppercase tracking-[0.2em] text-primary print:text-black">
        {number}
      </p>
      <h2 className="mt-2 text-2xl font-semibold">{title}</h2>
      <div className="mt-5">{children}</div>
    </section>
  );
}

export function PilotRoleGuideDocument({
  guide,
  signedInAs,
  firmName,
  buildSha,
  backHref,
}: {
  guide: PilotRoleGuide;
  signedInAs: string;
  firmName: string;
  buildSha: string;
  backHref: string;
}) {
  const generatedAt = new Date();
  const shortSha = buildSha === 'local-build' ? buildSha : buildSha.slice(0, 12);

  return (
    <main className="mx-auto max-w-5xl space-y-6 py-8 md:py-12 print:max-w-none print:space-y-4 print:bg-white print:py-0 print:text-black">
      <style>{`
        @page { size: A4 portrait; margin: 12mm; }
        @media print {
          body { background: white !important; }
          .pilot-observation-table { break-inside: avoid; }
          .pilot-guide-section { break-inside: avoid; }
        }
      `}</style>

      <div className="flex flex-wrap items-center justify-between gap-3 print:hidden">
        <a
          href={backHref}
          className="rounded-md border border-border bg-card px-4 py-2 text-sm font-semibold hover:border-primary/60"
        >
          Back
        </a>
        <PrintPageButton label="Print guide and checklist" />
      </div>

      <header className="border-4 border-primary bg-card p-6 md:p-8 print:border-black print:bg-white">
        <div className="flex flex-wrap items-start justify-between gap-6">
          <div className="max-w-3xl">
            <p className="text-sm font-semibold uppercase tracking-[0.22em] text-primary print:text-black">
              {firmName} · Synthetic pilot
            </p>
            <h1 className="mt-4 text-4xl font-semibold leading-tight md:text-5xl">{guide.label}</h1>
            <p className="mt-4 text-lg font-medium">{guide.audience}</p>
            <p className="mt-4 leading-7 text-muted-foreground print:text-black">{guide.purpose}</p>
          </div>
          <dl className="min-w-64 border border-border bg-background p-4 text-sm print:border-black print:bg-white">
            <div>
              <dt className="font-semibold">Signed in as</dt>
              <dd className="mt-1 break-all">{signedInAs}</dd>
            </div>
            <div className="mt-4">
              <dt className="font-semibold">Build</dt>
              <dd className="mt-1 font-mono text-xs">{shortSha}</dd>
            </div>
            <div className="mt-4">
              <dt className="font-semibold">Generated</dt>
              <dd className="mt-1">{generatedAt.toLocaleString('en-PH', { timeZone: 'Asia/Manila' })}</dd>
            </div>
          </dl>
        </div>

        <div className="mt-6 border-l-4 border-primary bg-primary/5 p-4 text-sm leading-6 print:border-black print:bg-white">
          <strong>Authority boundary:</strong> {guide.authority}
        </div>
      </header>

      <div className="pilot-guide-section">
        <GuideSection number="1" title="Normal routine">
          <ol className="space-y-4">
            {guide.steps.map((step, index) => (
              <li key={step.title} className="grid gap-3 border-b border-border pb-4 last:border-0 last:pb-0 md:grid-cols-[2.5rem_1fr] print:border-black">
                <span className="grid h-9 w-9 place-items-center rounded-full bg-primary font-semibold text-primary-foreground print:border print:border-black print:bg-white print:text-black">
                  {index + 1}
                </span>
                <div>
                  <h3 className="font-semibold">{step.title}</h3>
                  <p className="mt-2 text-sm leading-6 text-muted-foreground print:text-black">{step.detail}</p>
                  <p className="mt-2 text-sm leading-6">
                    <strong>Proof before moving on:</strong> {step.proof}
                  </p>
                </div>
              </li>
            ))}
          </ol>
        </GuideSection>
      </div>

      <div className="pilot-guide-section">
        <GuideSection number="2" title="Stop and escalate">
          <div className="space-y-4">
            {guide.stopRules.map((rule) => (
              <article key={rule.trigger} className="border-l-4 border-destructive bg-destructive/5 p-4 print:border-black print:bg-white">
                <p className="font-semibold">Stop when: {rule.trigger}</p>
                <p className="mt-2 text-sm leading-6">
                  <strong>Do this:</strong> {rule.action}
                </p>
              </article>
            ))}
          </div>
        </GuideSection>
      </div>

      <div className="pilot-observation-table">
        <GuideSection number="3" title="Observed pilot checklist">
          <p className="text-sm leading-6 text-muted-foreground print:text-black">
            A second person should observe the user without coaching. Record where help was needed; do not mark a task successful only because the system technically allowed it.
          </p>

          <div className="mt-5 overflow-x-auto">
            <table className="w-full min-w-[760px] border-collapse text-left text-xs">
              <thead>
                <tr>
                  <th className="border border-border p-2 print:border-black">Task</th>
                  <th className="border border-border p-2 print:border-black">Success evidence</th>
                  <th className="w-24 border border-border p-2 print:border-black">No help?</th>
                  <th className="w-24 border border-border p-2 print:border-black">Time</th>
                  <th className="w-48 border border-border p-2 print:border-black">Confusion / error</th>
                </tr>
              </thead>
              <tbody>
                {guide.observationTasks.map((item) => (
                  <tr key={item.task}>
                    <td className="border border-border p-3 align-top print:border-black">{item.task}</td>
                    <td className="border border-border p-3 align-top print:border-black">{item.success}</td>
                    <td className="h-20 border border-border p-3 align-top print:border-black">☐ Yes ☐ No</td>
                    <td className="border border-border p-3 align-top print:border-black">_____ min</td>
                    <td className="border border-border p-3 align-top print:border-black" />
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="mt-6 grid gap-5 md:grid-cols-2">
            <div className="border border-border p-4 print:border-black">
              <p className="font-semibold">Observed by</p>
              <div className="mt-8 border-b border-border print:border-black" />
              <p className="mt-2 text-xs">Name and signature</p>
            </div>
            <div className="border border-border p-4 print:border-black">
              <p className="font-semibold">Pilot date</p>
              <div className="mt-8 border-b border-border print:border-black" />
              <p className="mt-2 text-xs">Date and start time</p>
            </div>
          </div>

          <div className="mt-5 border border-border p-4 print:border-black">
            <p className="font-semibold">Required follow-up fixes</p>
            <div className="mt-4 h-28 bg-[linear-gradient(to_bottom,transparent_31px,currentColor_32px)] bg-[length:100%_32px] opacity-30" />
          </div>
        </GuideSection>
      </div>

      <footer className="border-t border-border pt-4 text-xs leading-5 text-muted-foreground print:border-black print:text-black">
        Synthetic pilot only. Do not enter real client information during observation. The build identifier above ties this checklist to the exact deployed code under review.
      </footer>
    </main>
  );
}
