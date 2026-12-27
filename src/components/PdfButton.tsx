"use client";

import { useState } from "react";
import type { DossierResult } from "@/lib/types";

/** Saves the brief as a PDF file. The PDF library is big, so it is only loaded on the first click. */
export function PdfButton({ result }: { result: DossierResult }) {
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");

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
      save(await brief.makePdf(result, (doc) => pdf(doc).toBlob()), brief.pdfName(result.company));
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

function save(file: Blob, name: string) {
  const url = URL.createObjectURL(file);
  const link = document.createElement("a");
  link.href = url;
  link.download = name;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 60_000); // some browsers read it a moment later
}
