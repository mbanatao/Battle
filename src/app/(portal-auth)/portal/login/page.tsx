import type { Metadata } from 'next';
import Link from 'next/link';
import { Suspense } from 'react';
import { BrandMark } from '@/components/brand/BrandMark';
import { PortalLoginForm } from '@/components/portal/PortalLoginForm';

export const metadata: Metadata = {
  title: 'Client Portal',
  robots: { index: false, follow: false },
};

export default function PortalLoginPage() {
  return (
    <main className="paper-grid grid min-h-screen place-items-center px-6 py-12">
      <div className="w-full max-w-md border border-border bg-card p-8 shadow-2xl md:p-10">
        <BrandMark />
        <div className="legal-rule my-8" />
        <p className="text-xs font-semibold uppercase tracking-[0.24em] text-secondary">Client portal</p>
        <h1 className="mt-4 text-3xl font-semibold">Secure matter access</h1>
        <p className="mt-3 text-sm leading-6 text-muted-foreground">
          Use the exact email address that Batalla & Associates approved for your matter.
        </p>
        <div className="mt-8">
          <Suspense fallback={<div className="text-sm text-muted-foreground">Loading secure login…</div>}>
            <PortalLoginForm />
          </Suspense>
        </div>
        <Link href="/" className="mt-8 block text-center text-sm text-muted-foreground hover:text-foreground">
          Return to public website
        </Link>
      </div>
    </main>
  );
}
