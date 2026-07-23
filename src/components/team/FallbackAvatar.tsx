import { cn } from '@/lib/utils';
import { initialsFor } from '@/lib/team/team-content';

/**
 * Accessible initials avatar used whenever an approved portrait is absent.
 * Never fabricates a photograph; it simply reserves the space with initials.
 */
export function FallbackAvatar({
  name,
  className,
}: {
  name: string | null | undefined;
  className?: string;
}) {
  const initials = initialsFor(name);
  return (
    <span
      role="img"
      aria-label={name ? `${name} (no portrait published)` : 'No portrait published'}
      className={cn(
        'grid aspect-[4/5] w-full place-items-center border border-border bg-accent/40 font-serif text-4xl font-semibold text-muted-foreground',
        className,
      )}
    >
      <span aria-hidden="true">{initials}</span>
    </span>
  );
}
