import { FIRM_IDENTITY } from '../lib/firm/identity';

export default function Loading() {
  return (
    <main
      className="grid place-items-center bg-background px-6 py-12 text-foreground"
      style={{ minHeight: 'var(--battle-visual-viewport-height)' }}
      aria-busy="true"
      aria-live="polite"
    >
      <div className="w-full max-w-md rounded-lg border border-border bg-card p-6 text-center shadow-sm">
        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-secondary">
          {FIRM_IDENTITY.shortName}
        </p>
        <h1 className="mt-3 text-2xl font-semibold">Opening Battle securely</h1>
        <p className="mt-3 text-sm leading-6 text-muted-foreground">
          Keep this screen open. Do not re-enter or upload information while the secure workspace is loading.
        </p>
        <div className="mx-auto mt-6 h-2 w-32 overflow-hidden rounded-full bg-muted">
          <div className="h-full w-1/2 animate-pulse rounded-full bg-secondary" />
        </div>
        <p className="mt-6 text-[0.7rem] font-semibold uppercase tracking-[0.14em] text-muted-foreground">
          Built by Banatao Systems
        </p>
      </div>
    </main>
  );
}
