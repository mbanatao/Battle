import Link from 'next/link';
import { Phone } from 'lucide-react';
import { BrandMark } from '@/components/brand/BrandMark';
import { Button } from '@/components/ui/button';
import { CALL_OFFICE_TEL_HREF, FIRM_IDENTITY } from '@/lib/firm/identity';

const navLinks = [
  { href: '/', label: 'Home' },
  { href: '/services', label: 'Services' },
  { href: '/about', label: 'About the Office' },
  { href: '/meet-the-team', label: 'Meet the Team' },
  { href: '/contact', label: 'Contact' },
];

export function PublicHeader() {
  return (
    <header className="sticky top-0 z-50 border-b border-border/80 bg-background/95 backdrop-blur">
      {/* Utility bar: secure access and the office phone number. */}
      <div className="border-b border-border/50 bg-primary text-primary-foreground">
        <div className="container flex items-center justify-between gap-4 py-1.5 text-xs">
          <a href={CALL_OFFICE_TEL_HREF} className="inline-flex items-center gap-1.5 font-medium">
            <Phone className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{FIRM_IDENTITY.mobile.display}</span>
          </a>
          <div className="flex items-center gap-4">
            <Link href="/portal/login" className="hover:underline">
              Client Portal
            </Link>
            <Link href="/login" className="hover:underline">
              Office Login
            </Link>
          </div>
        </div>
      </div>

      <div className="container flex min-h-20 items-center justify-between gap-6">
        <BrandMark />
        <nav className="hidden items-center gap-7 lg:flex" aria-label="Primary navigation">
          {navLinks.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              className="text-sm font-medium text-muted-foreground transition hover:text-foreground"
            >
              {link.label}
            </Link>
          ))}
        </nav>
        <div className="hidden items-center gap-2 sm:flex">
          <Button asChild className="rounded-none">
            <a href={CALL_OFFICE_TEL_HREF}>
              <Phone className="mr-2 h-4 w-4" aria-hidden="true" />
              Call the Office
            </a>
          </Button>
          <Button asChild variant="outline" className="rounded-none border-secondary/60 bg-transparent">
            <Link href="/book">Request Consultation</Link>
          </Button>
        </div>
      </div>

      {/* Mobile navigation and a prominent tap-to-call action. */}
      <div className="border-t border-border/50 lg:hidden">
        <nav className="container flex gap-5 overflow-x-auto py-3 text-sm" aria-label="Mobile navigation">
          {navLinks.map((link) => (
            <Link key={link.href} href={link.href} className="shrink-0 text-muted-foreground">
              {link.label}
            </Link>
          ))}
        </nav>
        <div className="container grid grid-cols-2 gap-2 pb-3 sm:hidden">
          <Button asChild className="rounded-none">
            <a href={CALL_OFFICE_TEL_HREF}>
              <Phone className="mr-2 h-4 w-4" aria-hidden="true" />
              Call the Office
            </a>
          </Button>
          <Button asChild variant="outline" className="rounded-none border-secondary/60">
            <Link href="/book">Request Consultation</Link>
          </Button>
        </div>
      </div>
    </header>
  );
}
