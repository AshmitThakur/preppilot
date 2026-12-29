"use client";

import { useEffect, useState } from "react";
import { saveFile } from "@/lib/save-file";
import type { DossierResult } from "@/lib/types";

/**
 * On paper, the pass and the stamps are hidden for a moment. When they come back, the browser would print the pass and
 * land the stamps all over again, so this skips them to the end.
 */
function skipReplay() {
  requestAnimationFrame(() => document.getAnimations().forEach((animation) => animation.finish()));
}

/** Saves the brief as a PDF file. The PDF library is big, so it is only loaded on the first click. */
export function PdfButton({ result }: { result: DossierResult }) {
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");

  useEffect(() => {
    window.addEventListener("afterprint", skipReplay);
    return () => window.removeEventListener("afterprint", skipReplay);
  }, []);

  async function download() {
    setBusy(true);
    setMessage("");
    try {
      const [{ pdf }, brief] = await Promise.all([import("@react-pdf/renderer"), import("@/lib/brief-pdf")]);
      if (!brief.canMakePdf(result)) {
        setMessage("This brief has letters our PDF can't show, so use the print window and choose Save as PDF.");
        window.print();
        return;
      }
      brief.registerFonts();
      saveFile(await brief.makePdf(result, (doc) => pdf(doc).toBlob()), brief.pdfName(result.company));
    } catch (error) {
      console.error("PDF failed:", error);
      setMessage("Couldn't make the PDF. Try again, or print this page and choose Save as PDF.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="no-print flex flex-wrap items-center gap-3">
      <button onClick={download} disabled={busy} className="btn-plain shrink-0 text-sm">
        {busy ? "Making PDF..." : "Download PDF"}
      </button>
      <p role="status" className="text-sm">{message}</p>
    </div>
  );
}
