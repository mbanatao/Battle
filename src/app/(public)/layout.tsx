import { PublicAnalyticsProvider } from '@/components/analytics/PublicAnalyticsProvider';
import { PublicFooter } from '@/components/public/PublicFooter';
import { PublicHeader } from '@/components/public/PublicHeader';
import { buildFirmStructuredData } from '@/lib/firm/identity';

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL;

export default function PublicLayout({ children }: { children: React.ReactNode }) {
  const structuredData = buildFirmStructuredData(siteUrl);
  return (
    <PublicAnalyticsProvider>
      <div className="min-h-screen">
        {/* Approved-facts-only structured data for search engines. */}
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(structuredData) }}
        />
        <PublicHeader />
        <main>{children}</main>
        <PublicFooter />
      </div>
    </PublicAnalyticsProvider>
  );
}
