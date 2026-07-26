import type { Metadata, Viewport } from 'next';
import { MobileViewportController } from '../components/mobile/MobileViewportController';
import './globals.css';

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL ?? 'https://battletested.vercel.app'),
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
  manifest: '/site.webmanifest',
  icons: {
    icon: [
      { url: '/favicon.ico', sizes: 'any' },
      { url: '/favicon-32x32.png', sizes: '32x32', type: 'image/png' },
      { url: '/favicon-16x16.png', sizes: '16x16', type: 'image/png' },
    ],
    apple: [{ url: '/apple-touch-icon.png', sizes: '180x180', type: 'image/png' }],
  },
  openGraph: {
    type: 'website',
    title: 'Batalla & Associates, Law & Business Offices',
    description:
      'A law and business office in Makati City. Call the office or request a consultation to get started.',
    images: [
      {
        url: '/opengraph-image.png',
        width: 1200,
        height: 630,
        alt: 'Batalla & Associates, Law & Business Offices',
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Batalla & Associates, Law & Business Offices',
    description:
      'A law and business office in Makati City. Call the office or request a consultation to get started.',
    images: ['/twitter-image.png'],
  },
  other: {
    'msapplication-config': '/browserconfig.xml',
  },
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
  themeColor: '#111214',
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body>
        <MobileViewportController />
        {children}
      </body>
    </html>
  );
}
