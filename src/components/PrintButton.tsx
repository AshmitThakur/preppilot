"use client";

export function PrintButton() {
  return (
    <button
      onClick={() => window.print()}
      className="no-print shrink-0 rounded-md border border-rule bg-sheet px-3 py-1.5 text-sm hover:border-accent hover:text-accent"
    >
      Download PDF
    </button>
  );
}
