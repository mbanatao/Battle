import type { Metadata } from 'next';
import Link from 'next/link';
import { Suspense } from 'react';
import { BrandMark } from '@/components/brand/BrandMark';
import { MfaChallengeForm } from '@/components/auth/MfaChallengeForm';

export const metadata: Metadata = {
  title: 'Verify Office Sign-In',
  robots: { index: false, follow: false },
};

export default function OfficeMfaPage() {
  return (
    <main className="paper-grid grid min-h-screen place-items-center px-6 py-12">
      <div className="w-full max-w-md border border-border bg-card p-8 shadow-2xl md:p-10">
        <BrandMark />
        <div className="legal-rule my-8" />
        <p className="text-xs font-semibold uppercase tracking-[0.22em] text-secondary">Second factor</p>
        <h1 className="mt-3 text-3xl font-semibold">Verify this office sign-in</h1>
        <p className="mt-3 text-sm leading-6 text-muted-foreground">
          This account has multi-factor authentication enrolled. A password or email link alone is not enough for the protected office session.
        </p>
        <div className="mt-8">
          <Suspense fallback={<div className="text-sm text-muted-foreground">Loading authenticator challenge…</div>}>
            <MfaChallengeForm />
          </Suspense>
        </div>
        <Link href="/login" className="mt-8 block text-center text-sm text-muted-foreground hover:text-foreground">
          Return to office login
        </Link>
      </div>
    </main>
  );
}
