import Link from 'next/link';
import { KeyRound } from 'lucide-react';
import { PageHeader } from '@/components/dashboard/PageHeader';

const controls = [
  ['Authentication', 'Supabase Auth with SSR cookie refresh and server-side identity verification'],
  ['Authorization', 'Firm membership plus PostgreSQL Row Level Security'],
  ['Sensitive administration', 'Privileged office actions require role checks and are being moved behind AAL2 sessions'],
  ['Documents', 'Private Supabase Storage with matter-scoped paths, integrity checks and fail-closed quarantine'],
  ['Auditability', 'Append-only audit and domain-event tables; direct mutation is denied'],
  ['Deployment', 'Vercel hosts the web application; service-role and scanner secrets remain outside browser code'],
];

export default function SecurityPage() {
  return (
    <div className="space-y-8">
      <PageHeader
        eyebrow="Security"
        title="Firm security controls"
        description="Confidentiality must be structural. Hiding a button in the browser is not authorization."
      />

      <section className="border border-primary/30 bg-primary/5 p-5 md:p-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <KeyRound className="mt-1 h-5 w-5 text-secondary" aria-hidden="true" />
            <div>
              <h2 className="font-semibold">Individual passwords and authenticators</h2>
              <p className="mt-2 max-w-2xl text-sm leading-6 text-muted-foreground">
                Each office user manages their own authenticator and password. QR codes, setup secrets and one-time codes must never be shared through the team-administration screen.
              </p>
            </div>
          </div>
          <Link
            href="/dashboard/account/security"
            className="inline-flex min-h-11 items-center justify-center rounded-md bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground hover:bg-primary/90"
          >
            Open Account Security
          </Link>
        </div>
      </section>

      <div className="grid gap-4 md:grid-cols-2">
        {controls.map(([title, detail]) => (
          <article key={title} className="rounded-lg border border-border bg-card p-5">
            <h2 className="font-sans text-base font-semibold">{title}</h2>
            <p className="mt-3 text-sm leading-6 text-muted-foreground">{detail}</p>
          </article>
        ))}
      </div>
    </div>
  );
}
