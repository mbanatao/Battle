import type { Metadata } from 'next';
import Link from 'next/link';
import { Clock3, ShieldAlert } from 'lucide-react';
import { BrandMark } from '@/components/brand/BrandMark';
import { LogoutButton } from '@/components/dashboard/LogoutButton';
import { requirePortalUser } from '@/lib/auth/portal';
import { Button } from '@/components/ui/button';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Portal Access Pending',
  robots: { index: false, follow: false },
};

export default async function PortalAccessPendingPage() {
  const user = await requirePortalUser();

  return (
    <main className="paper-grid grid min-h-screen place-items-center px-6 py-12">
      <div className="w-full max-w-xl border border-border bg-card p-8 shadow-2xl md:p-10">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <BrandMark />
          <LogoutButton redirectTo="/portal/login" className="text-muted-foreground hover:text-foreground" />
        </div>
        <div className="legal-rule my-8" />
        <div className="flex items-start gap-4">
          <span className="grid h-12 w-12 shrink-0 place-items-center border border-secondary/40 bg-background">
            <Clock3 className="h-6 w-6 text-secondary" aria-hidden="true" />
          </span>
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.22em] text-secondary">Client portal</p>
            <h1 className="mt-3 text-3xl font-semibold">No active matter grant yet</h1>
          </div>
        </div>
        <p className="mt-6 leading-7 text-muted-foreground">
          The email <strong className="text-foreground">{user.userEmail ?? 'on this account'}</strong> is authenticated, but the law office has not granted it an active client-portal matter.
        </p>
        <div className="mt-6 flex gap-3 border border-border bg-muted/40 p-4 text-sm leading-6">
          <ShieldAlert className="mt-0.5 h-5 w-5 shrink-0 text-secondary" aria-hidden="true" />
          <p>
            This is intentional: creating an account never exposes a matter. Ask the office to approve this exact email address, then return here.
          </p>
        </div>
        <div className="mt-8 flex flex-col gap-3 sm:flex-row">
          <Button asChild className="rounded-none">
            <Link href="/portal">Check access again</Link>
          </Button>
          <Button asChild variant="outline" className="rounded-none">
            <Link href="/contact">Contact the office</Link>
          </Button>
        </div>
      </div>
    </main>
  );
}
