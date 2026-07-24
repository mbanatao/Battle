import { ContactLinkTracker } from '@/components/analytics/ContactLinkTracker';
import { PostHogProvider } from '@/components/analytics/PostHogProvider';
import { PublicFooter } from '@/components/public/PublicFooter';
import { PublicHeader } from '@/components/public/PublicHeader';
import { buildFirmStructuredData } from '@/lib/firm/identity';

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL;

export default function PublicLayout({ children }: { children: React.ReactNode }) {
  const structuredData = buildFirmStructuredData(siteUrl);
  return (
    // Analytics is scoped to the public marketing layout only. It never mounts
    // on the authenticated dashboard, client portal or auth route groups.
    <PostHogProvider>
      <div className="min-h-screen">
        {/* Approved-facts-only structured data for search engines. */}
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(structuredData) }}
        />
        <ContactLinkTracker />
        <PublicHeader />
        <main>{children}</main>
        <PublicFooter />
      </div>
    </PostHogProvider>
  );
}
