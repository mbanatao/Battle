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
      className={`inline-flex items-center gap-2.5 text-primary-foreground/60 ${className}`.trim()}
      data-banatao-maker-mark="true"
      data-banatao-kit-version="1.0"
      data-banatao-platform="battle"
      data-banatao-placement="footer"
    >
      <Image
        src="/brand/banatao/red-apple-mark-32.png"
        width={32}
        height={32}
        alt=""
        className="h-8 w-auto shrink-0"
      />
      <span className="text-[11px] font-medium uppercase tracking-[0.16em]">
        Built by <span className="text-primary-foreground/85">Banatao Systems</span>
      </span>
    </p>
  );
}
