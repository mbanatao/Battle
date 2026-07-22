'use client';

export function PrintPageButton({ label = 'Print this guide' }: { label?: string }) {
  return (
    <button
      type="button"
      onClick={() => window.print()}
      className="min-h-11 rounded-md bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground hover:bg-primary/90 print:hidden"
    >
      {label}
    </button>
  );
}
