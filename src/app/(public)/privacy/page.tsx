import type { Metadata } from 'next';
import { AnalyticsPreferencesButton } from '@/components/analytics/AnalyticsPreferencesButton';
import { PageHero } from '@/components/public/PageHero';

export const metadata: Metadata = { title: 'Privacy Notice' };

export default function PrivacyPage() {
  return (
    <>
      <PageHero
        eyebrow="Privacy"
        title="Draft privacy notice for formal legal review."
        description="This page establishes the operating baseline for consent, secure storage, access control, retention, and data-subject requests. It must be approved by the firm before production launch."
      />
      <article className="prose prose-zinc mx-auto max-w-3xl px-6 py-20">
        <h2>Information collected</h2>
        <p>
          The office may collect identity, contact, scheduling, conflict-check, and matter-summary information
          submitted through this website. Public forms should not be used to transmit original evidence or
          unnecessary sensitive personal information.
        </p>
        <h2>Purpose</h2>
        <p>
          Information is used to review inquiries, perform conflict screening, arrange consultations, maintain
          office records, secure the system, and comply with lawful professional obligations.
        </p>
        <h2>Access and storage</h2>
        <p>
          Access is restricted by role and firm membership. Documents are intended to remain in private storage
          and be delivered through time-limited authorized links rather than public URLs.
        </p>
        <h2>Website analytics</h2>
        <p>
          Public pages use optional PostHog analytics, session replay, error tracking,
          heatmaps and performance measurements only after you accept the analytics
          notice. The office dashboard, client portal, login pages and public-form
          contents are excluded. Recordings mask all text and inputs; campaign values
          are limited to non-personal codes; names, contact details, legal narratives,
          documents and internal record identifiers are never sent to PostHog.
        </p>
        <p>
          Supabase remains the office system of record. When analytics consent is
          present, it may expose a separate de-identified conversion table to PostHog
          for aggregate funnel reporting. You can change your choice at any time:{' '}
          <AnalyticsPreferencesButton className="font-medium text-foreground underline underline-offset-4" />.
        </p>
        <h2>Retention and requests</h2>
        <p>
          Final retention periods, deletion rules, legal holds, contact details for privacy requests, and any
          required Data Protection Officer information must be confirmed before launch.
        </p>
      </article>
    </>
  );
}
