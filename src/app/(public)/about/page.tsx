import type { Metadata } from 'next';
import { PageHero } from '@/components/public/PageHero';
import {
  CallOfficeButton,
  OfficeContactDetails,
  RequestConsultationButton,
} from '@/components/public/OfficeContact';
import { FIRM_IDENTITY } from '@/lib/firm/identity';

export const metadata: Metadata = {
  title: 'About the Office',
  description: `${FIRM_IDENTITY.officialName} is a law and business office in ${FIRM_IDENTITY.address.city}.`,
};

export default function AboutPage() {
  return (
    <>
      <PageHero
        eyebrow="About the Office"
        title={`${FIRM_IDENTITY.officialName}.`}
        description={`A law and business office located in ${FIRM_IDENTITY.address.city}, offering consultation, document work and help with civil and other legal matters.`}
      />
      <section className="container grid gap-12 py-20 lg:grid-cols-[1.2fr_0.8fr]">
        <div className="space-y-6 text-base leading-8 text-muted-foreground">
          <p>
            {FIRM_IDENTITY.officialName} helps individuals and businesses understand their options and
            handle legal and document-related concerns. People usually begin by calling the office or
            requesting a consultation and describing the situation in plain words.
          </p>
          <p>
            The office keeps client information confidential and handles each matter with care. Records
            are organized so that nothing is lost and follow-through is dependable — the same discipline
            the office applies to paper files is carried into how work is tracked.
          </p>
          <p>
            Attorney profiles, credentials, and detailed background will be published here only after the
            office confirms them in writing. Rather than list claims that have not been verified, this
            page keeps to what the office does and how to reach it. Please call for anything you need to
            confirm about a specific person or matter.
          </p>
        </div>
        <aside className="border border-border bg-card p-8">
          <p className="text-xs font-semibold uppercase tracking-[0.24em] text-secondary">Contact</p>
          <div className="mt-6">
            <OfficeContactDetails />
          </div>
          <div className="mt-8 flex flex-col gap-3">
            <CallOfficeButton />
            <RequestConsultationButton />
          </div>
        </aside>
      </section>
    </>
  );
}
