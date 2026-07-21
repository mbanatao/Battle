'use client';

export function PrintFolderButton() {
  return (
    <button
      type="button"
      onClick={() => window.print()}
      className="rounded bg-gray-900 px-4 py-2 text-sm font-semibold text-white print:hidden"
    >
      Print cover and slip
    </button>
  );
}
