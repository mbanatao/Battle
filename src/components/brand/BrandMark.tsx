import Link from 'next/link';
import { cn } from '@/lib/utils';
import { FIRM_IDENTITY } from '@/lib/firm/identity';

/**
 * Interim typographic wordmark.
 *
 * The firm's final approved logo assets (horizontal logo, compact mark,
 * monochrome, black/gold, ivory, print-safe, favicon, email header, folder
 * cover) do not yet exist on record. Rather than present a generic decorative
 * icon as if it were the official logo, this renders a restrained typographic
 * monogram from the approved office name. Replace with the approved assets when
 * they are delivered (see docs/CAPABILITY_REGISTER.md → Branding).
 */
export function BrandMark({
  compact = false,
  className,
  href = '/',
}: {
  compact?: boolean;
  className?: string;
  href?: string;
}) {
  return (
    <Link
      href={href}
      className={cn('inline-flex items-center gap-3', className)}
      aria-label={FIRM_IDENTITY.officialName}
    >
      <span
        className="grid h-10 w-10 shrink-0 place-items-center border border-secondary/60 bg-primary font-serif text-sm font-semibold tracking-tight text-primary-foreground"
        aria-hidden="true"
      >
        B&amp;A
      </span>
      <span className="leading-none">
        <span className="block font-serif text-lg font-semibold tracking-wide">
          {FIRM_IDENTITY.shortName}
        </span>
        {!compact ? (
          <span className="mt-1 block text-[10px] font-semibold uppercase tracking-[0.28em] text-muted-foreground">
            {FIRM_IDENTITY.tagline}
          </span>
        ) : null}
      </span>
    </Link>
  );
}
