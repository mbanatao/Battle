import type { Metadata } from 'next';
import { FileText, Gavel, ScrollText, Stamp } from 'lucide-react';
import { PageHero } from '@/components/public/PageHero';
import {
  CallOfficeButton,
  RequestConsultationButton,
} from '@/components/public/OfficeContact';
import { APPROVED_SERVICES } from '@/lib/firm/identity';

export const metadata: Metadata = {
  title: 'Services',
  description:
    'Legal consultation, document review and preparation, notarial and document-related inquiries, and civil and other legal matters.',
};

const serviceIcons = [Gavel, FileText, Stamp, ScrollText];

export default function ServicesPage() {
  return (
    <>
      <PageHero
        eyebrow="Services"
        title="How the office can help you."
        description="These are the services the office offers. If you are unsure which one fits your situation, call the office and describe it in plain words."
      />
      <section className="container py-20">
        <div className="grid gap-6 md:grid-cols-2">
          {APPROVED_SERVICES.map((service, index) => {
            const Icon = serviceIcons[index] ?? FileText;
            return (
              <article key={service.key} className="border border-border bg-card p-8">
                <Icon className="h-7 w-7 text-secondary" aria-hidden="true" />
                <h2 className="mt-6 text-2xl font-semibold">{service.heading}</h2>
                <p className="mt-4 leading-7 text-muted-foreground">{service.summary}</p>
              </article>
            );
          })}
        </div>

        <div className="mt-14 border border-border bg-card/50 p-8 md:p-10">
          <h2 className="text-2xl font-semibold">Not sure if the office can help?</h2>
          <p className="mt-4 max-w-2xl leading-7 text-muted-foreground">
            That is fine. Call the office or request a consultation and describe your concern. The office
            will let you know whether it is something it can handle and what the next step would be. A
            request does not confirm an appointment, and no attorney-client relationship exists until a
            written engagement is accepted.
          </p>
          <div className="mt-8 flex flex-col gap-3 sm:flex-row">
            <CallOfficeButton />
            <RequestConsultationButton />
          </div>
        </div>
      </section>
    </>
  );
}
