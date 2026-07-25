import type { Metadata } from 'next';
import { Analytics } from '@vercel/analytics/next';
import { SpeedInsights } from '@vercel/speed-insights/next';
import { PostHogProvider } from '@/components/analytics/PostHogProvider';
import './globals.css';

export const metadata: Metadata = {
  title: {
    default: 'Batalla & Associates, Law & Business Offices',
    template: '%s | Batalla & Associates, Law & Business Offices',
  },
  description:
    'Batalla & Associates, Law & Business Offices — a law and business office in Makati City offering legal consultation, document review and preparation, notarial and document-related inquiries, and help with civil and other legal matters.',
  robots: {
    index: true,
    follow: true,
  },
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body>
        <PostHogProvider>{children}</PostHogProvider>
        <Analytics />
        <SpeedInsights />
      </body>
    </html>
  );
}
