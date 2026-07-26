import Image from 'next/image';

type BanataoMakerMarkProps = {
  className?: string;
};

/**
 * Ownership mark for Banatao-built platforms.
 *
 * This remains visually subordinate to the product's own identity. It is not
 * the Batalla & Associates office logo.
 */
export function BanataoMakerMark({ className = '' }: BanataoMakerMarkProps) {
  return (
    <p
      className={`inline-flex items-center gap-3 text-primary-foreground/60 ${className}`.trim()}
      data-banatao-maker-mark="true"
      data-banatao-kit-version="1.0"
      data-banatao-platform="battle"
      data-banatao-placement="footer"
    >
      <Image
        src="/brand/banatao/red-apple-mark-96.png"
        width={45}
        height={48}
        alt=""
        className="h-12 w-auto shrink-0"
      />
      <span className="flex flex-col gap-1 leading-none">
        <span className="text-[9px] font-semibold uppercase tracking-[0.22em]">
          Built by{' '}
        </span>
        <span className="text-[11px] font-semibold uppercase tracking-[0.14em] text-primary-foreground/85">
          Banatao Systems
        </span>
      </span>
    </p>
  );
}
