import type { Metadata } from 'next';
import Link from 'next/link';
import { PageHero } from '@/components/public/PageHero';
import {
  CallOfficeButton,
  OfficeContactDetails,
  RequestConsultationButton,
} from '@/components/public/OfficeContact';
import { Button } from '@/components/ui/button';
import { FIRM_IDENTITY } from '@/lib/firm/identity';

export const metadata: Metadata = {
  title: 'Contact',
  description: `Call, email or visit ${FIRM_IDENTITY.officialName} in ${FIRM_IDENTITY.address.city}.`,
};

export default function ContactPage() {
  return (
    <>
      <PageHero
        eyebrow="Contact"
        title="Call, visit, or request a consultation."
        description="For anything urgent or time-sensitive, please call the office directly rather than waiting on the online form."
      />
      <section className="container grid gap-10 py-20 lg:grid-cols-[1fr_1fr]">
        <div className="border border-border bg-card p-8 md:p-10">
          <h2 className="text-2xl font-semibold">Office details</h2>
          <div className="mt-8">
            <OfficeContactDetails />
          </div>
          <div className="mt-10 flex flex-col gap-3 sm:flex-row" data-cta-location="contact_card">
            <CallOfficeButton />
            <RequestConsultationButton />
          </div>
        </div>

        <div className="space-y-6">
          <article className="border border-border bg-card p-8">
            <h2 className="text-xl font-semibold">Request a consultation</h2>
            <p className="mt-3 leading-7 text-muted-foreground">
              Send a preferred date, time window and consultation mode. Submitting the form does not
              confirm an appointment; the office will contact you to arrange a time.
            </p>
            <Button asChild className="mt-6 rounded-none">
              <Link href="/book">Request consultation</Link>
            </Button>
          </article>
          <article className="border border-border bg-card p-8">
            <h2 className="text-xl font-semibold">Send a general inquiry</h2>
            <p className="mt-3 leading-7 text-muted-foreground">
              Provide your name, a short summary and a safe way to be contacted. Please do not send
              original documents, evidence or highly sensitive details through the public form.
            </p>
            <Button asChild variant="outline" className="mt-6 rounded-none border-secondary/60">
              <Link href="/inquiry">Open inquiry form</Link>
            </Button>
          </article>
          <p className="border-l-2 border-secondary/70 pl-4 text-sm leading-6 text-muted-foreground">
            No attorney-client relationship is created by contacting the office or submitting a form. A
            relationship begins only when the office completes its review and a written engagement is
            accepted.
          </p>
        </div>
      </section>
    </>
  );
}
