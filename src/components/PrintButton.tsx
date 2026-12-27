"use client";

export function PrintButton() {
  return (
    <button
      onClick={() => window.print()}
      className="no-print btn-plain shrink-0 text-sm"
    >
      Download PDF
    </button>
  );
}
