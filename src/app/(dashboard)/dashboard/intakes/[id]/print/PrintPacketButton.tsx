'use client';

export function PrintPacketButton() {
  return (
    <button
      type="button"
      onClick={() => window.print()}
      className="rounded bg-gray-900 px-4 py-2 text-sm text-white"
    >
      Print Packet
    </button>
  );
}
