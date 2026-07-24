import Link from 'next/link';
import { ArrowRight, FileText, Gavel, ScrollText, Stamp } from 'lucide-react';
import {
  CallOfficeButton,
  OfficeContactDetails,
  RequestConsultationButton,
} from '@/components/public/OfficeContact';
import { APPROVED_SERVICES, FIRM_IDENTITY } from '@/lib/firm/identity';

const serviceIcons = [Gavel, FileText, Stamp, ScrollText];

export default function HomePage() {
  return (
    <>
      <section className="paper-grid overflow-hidden border-b border-border">
        <div className="container grid min-h-[600px] items-center gap-16 py-20 lg:grid-cols-[1.15fr_0.85fr]">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.3em] text-secondary">
              {FIRM_IDENTITY.tagline} · {FIRM_IDENTITY.address.city}
            </p>
            <h1 className="mt-7 max-w-4xl font-serif text-5xl font-semibold leading-[1.05] tracking-tight md:text-6xl">
              {FIRM_IDENTITY.officialName}
            </h1>
            <p className="mt-8 max-w-2xl text-lg leading-8 text-muted-foreground">
              A law and business office in {FIRM_IDENTITY.address.city} offering legal consultation,
              document review and preparation, notarial and document-related inquiries, and help with
              civil and other legal matters. Call the office or request a consultation to get started.
            </p>
            <div className="mt-10 flex flex-col gap-3 sm:flex-row">
              <CallOfficeButton />
              <RequestConsultationButton />
            </div>
          </div>

          <aside className="border border-border bg-card p-8 shadow-[0_30px_80px_-50px_rgba(0,0,0,0.45)] md:p-10">
            <p className="text-xs font-semibold uppercase tracking-[0.24em] text-secondary">Contact the office</p>
            <div className="mt-6">
              <OfficeContactDetails />
            </div>
          </aside>
        </div>
      </section>

      <section className="container py-20 md:py-24">
        <div className="max-w-3xl">
          <p className="text-xs font-semibold uppercase tracking-[0.28em] text-secondary">How the office can help</p>
          <h2 className="mt-5 text-4xl font-semibold md:text-5xl">Services</h2>
          <p className="mt-6 text-lg leading-8 text-muted-foreground">
            The office assists individuals and businesses with the following. If you are not sure which
            one fits your situation, call and describe it in plain words.
          </p>
        </div>
        <div className="mt-14 grid gap-6 md:grid-cols-2">
          {APPROVED_SERVICES.map((service, index) => {
            const Icon = serviceIcons[index] ?? FileText;
            return (
              <article key={service.key} className="border border-border bg-card p-7">
                <Icon className="h-6 w-6 text-secondary" aria-hidden="true" />
                <h3 className="mt-6 text-2xl font-semibold">{service.heading}</h3>
                <p className="mt-4 text-sm leading-7 text-muted-foreground">{service.summary}</p>
              </article>
            );
          })}
        </div>
        <div className="mt-10">
          <Link
            href="/services"
            className="inline-flex items-center gap-2 text-sm font-semibold text-foreground underline-offset-4 hover:underline"
          >
            More about these services <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </div>
      </section>

      <section className="border-t border-border bg-card/40">
        <div className="container grid gap-10 py-16 md:grid-cols-[1.1fr_0.9fr] md:py-20">
          <div>
            <h2 className="text-3xl font-semibold md:text-4xl">Before you send anything</h2>
            <div className="mt-6 space-y-4 text-base leading-7 text-muted-foreground">
              <p>
                Requesting a consultation is the first step, not a confirmed appointment. The office will
                review your request and contact you to arrange a time.
              </p>
              <p>
                No attorney-client relationship exists until the office completes its review and a written
                engagement is accepted.
              </p>
              <p className="border-l-2 border-secondary/70 pl-4 font-medium text-foreground">
                For anything urgent, or a deadline that is close, please call the office directly instead
                of waiting on the online form. Do not send original documents or highly sensitive details
                through the public form.
              </p>
            </div>
            <div className="mt-8 flex flex-col gap-3 sm:flex-row">
              <CallOfficeButton />
              <RequestConsultationButton />
            </div>
          </div>
          <div className="border border-border bg-background p-8">
            <p className="text-xs font-semibold uppercase tracking-[0.24em] text-secondary">Visit</p>
            <div className="mt-6">
              <OfficeContactDetails />
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
