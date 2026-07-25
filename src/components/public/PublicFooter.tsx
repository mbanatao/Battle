import Link from 'next/link';
import { AnalyticsPreferencesButton } from '@/components/analytics/AnalyticsPreferencesButton';
import { BrandMark } from '@/components/brand/BrandMark';
import { OfficeContactDetails } from '@/components/public/OfficeContact';
import { FIRM_IDENTITY } from '@/lib/firm/identity';

const officeLinks = [
  { href: '/services', label: 'Services' },
  { href: '/about', label: 'About the Office' },
  { href: '/meet-the-team', label: 'Meet the Team' },
  { href: '/contact', label: 'Contact' },
];

const accessLinks = [
  { href: '/book', label: 'Request Consultation' },
  { href: '/portal/login', label: 'Client Portal' },
  { href: '/login', label: 'Office Login' },
  { href: '/privacy', label: 'Privacy Notice' },
  { href: '/disclaimer', label: 'Legal Disclaimer' },
];

export function PublicFooter() {
  return (
    <footer className="border-t border-border bg-primary text-primary-foreground">
      <div className="container grid gap-10 py-14 md:grid-cols-[1.3fr_1fr_1fr]">
        <div>
          <BrandMark className="text-primary-foreground" />
          <p className="mt-5 max-w-md text-sm leading-6 text-primary-foreground/70">
            {FIRM_IDENTITY.officialName}. Information on this website is general in nature. Sending an
            inquiry or requesting a consultation does not create an attorney-client relationship.
          </p>
          <div className="mt-8 max-w-sm">
            <OfficeContactDetails tone="inverted" />
          </div>
        </div>
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.24em] text-secondary">Office</p>
          <div className="mt-4 grid gap-3 text-sm text-primary-foreground/75">
            {officeLinks.map((link) => (
              <Link key={link.href} href={link.href} className="hover:text-primary-foreground">
                {link.label}
              </Link>
            ))}
          </div>
        </div>
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.24em] text-secondary">Access</p>
          <div className="mt-4 grid gap-3 text-sm text-primary-foreground/75">
            {accessLinks.map((link) => (
              <Link key={link.href} href={link.href} className="hover:text-primary-foreground">
                {link.label}
              </Link>
            ))}
            <AnalyticsPreferencesButton className="hover:text-primary-foreground" />
          </div>
        </div>
      </div>
      <div className="border-t border-primary-foreground/10 py-5">
        <div className="container text-xs text-primary-foreground/55">
          © {new Date().getFullYear()} {FIRM_IDENTITY.officialName}. All rights reserved.
        </div>
      </div>
    </footer>
  );
}
