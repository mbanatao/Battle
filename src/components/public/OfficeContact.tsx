import Link from 'next/link';
import { Clock, Mail, MapPin, Phone, Smartphone } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import {
  CALL_OFFICE_TEL_HREF,
  DIRECTIONS_HREF,
  EMAIL_MAILTO_HREF,
  FIRM_ADDRESS_LINES,
  FIRM_IDENTITY,
  LANDLINE_TEL_HREF,
} from '@/lib/firm/identity';

/** Primary action: tap-to-call the office (mobile number is the dial target). */
export function CallOfficeButton({ className }: { className?: string }) {
  return (
    <Button asChild size="lg" className={cn('h-12 rounded-none px-7', className)}>
      <a href={CALL_OFFICE_TEL_HREF} data-ph-cta="call_office" data-ph-placement="primary_button">
        <Phone className="mr-2 h-4 w-4" aria-hidden="true" />
        Call the Office
      </a>
    </Button>
  );
}

/** Primary action: request a consultation through the secure form. */
export function RequestConsultationButton({
  variant = 'outline',
  className,
}: {
  variant?: 'default' | 'outline';
  className?: string;
}) {
  return (
    <Button
      asChild
      size="lg"
      variant={variant}
      className={cn('h-12 rounded-none px-7', variant === 'outline' && 'border-secondary/60', className)}
    >
      <Link href="/book" data-ph-cta="request_consultation" data-ph-placement="primary_button">
        Request Consultation
      </Link>
    </Button>
  );
}

/**
 * Canonical office contact details, rendered from the single verified source.
 * Used on the contact page, footer and home so the address, numbers and email
 * are identical everywhere.
 */
export function OfficeContactDetails({
  className,
  tone = 'default',
}: {
  className?: string;
  tone?: 'default' | 'inverted';
}) {
  const labelClass =
    tone === 'inverted' ? 'text-primary-foreground/60' : 'text-muted-foreground';
  const valueClass = tone === 'inverted' ? 'text-primary-foreground' : 'text-foreground';
  const linkClass =
    tone === 'inverted'
      ? 'text-primary-foreground underline-offset-4 hover:underline'
      : 'text-foreground underline-offset-4 hover:underline';

  return (
    <dl className={cn('grid gap-5 text-sm', className)}>
      <div className="flex gap-3">
        <MapPin className="mt-0.5 h-5 w-5 shrink-0 text-secondary" aria-hidden="true" />
        <div>
          <dt className={cn('text-xs font-semibold uppercase tracking-[0.18em]', labelClass)}>
            Visit the office
          </dt>
          <dd className={cn('mt-1 not-italic leading-6', valueClass)}>
            {FIRM_ADDRESS_LINES.map((line) => (
              <span key={line} className="block">
                {line}
              </span>
            ))}
            <a
              href={DIRECTIONS_HREF}
              target="_blank"
              rel="noreferrer"
              className={cn('mt-1 inline-block', linkClass)}
              data-ph-cta="get_directions"
              data-ph-placement="contact_details"
            >
              Get directions
            </a>
          </dd>
        </div>
      </div>

      <div className="flex gap-3">
        <Phone className="mt-0.5 h-5 w-5 shrink-0 text-secondary" aria-hidden="true" />
        <div>
          <dt className={cn('text-xs font-semibold uppercase tracking-[0.18em]', labelClass)}>Landline</dt>
          <dd className={cn('mt-1 leading-6', valueClass)}>
            <a
              href={LANDLINE_TEL_HREF}
              className={linkClass}
              data-ph-cta="call_landline"
              data-ph-placement="contact_details"
            >
              {FIRM_IDENTITY.landline.display}
            </a>
          </dd>
        </div>
      </div>

      <div className="flex gap-3">
        <Smartphone className="mt-0.5 h-5 w-5 shrink-0 text-secondary" aria-hidden="true" />
        <div>
          <dt className={cn('text-xs font-semibold uppercase tracking-[0.18em]', labelClass)}>Mobile</dt>
          <dd className={cn('mt-1 leading-6', valueClass)}>
            <a
              href={CALL_OFFICE_TEL_HREF}
              className={linkClass}
              data-ph-cta="call_mobile"
              data-ph-placement="contact_details"
            >
              {FIRM_IDENTITY.mobile.display}
            </a>
          </dd>
        </div>
      </div>

      <div className="flex gap-3">
        <Mail className="mt-0.5 h-5 w-5 shrink-0 text-secondary" aria-hidden="true" />
        <div>
          <dt className={cn('text-xs font-semibold uppercase tracking-[0.18em]', labelClass)}>Email</dt>
          <dd className={cn('mt-1 leading-6', valueClass)}>
            <a
              href={EMAIL_MAILTO_HREF}
              className={linkClass}
              data-ph-cta="email_office"
              data-ph-placement="contact_details"
            >
              {FIRM_IDENTITY.email}
            </a>
          </dd>
        </div>
      </div>

      <div className="flex gap-3">
        <Clock className="mt-0.5 h-5 w-5 shrink-0 text-secondary" aria-hidden="true" />
        <div>
          <dt className={cn('text-xs font-semibold uppercase tracking-[0.18em]', labelClass)}>
            Before you visit
          </dt>
          <dd className={cn('mt-1 leading-6', valueClass)}>
            Please call or request a consultation first so the office can prepare and confirm a time.
          </dd>
        </div>
      </div>
    </dl>
  );
}
