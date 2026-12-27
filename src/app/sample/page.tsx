import type { Metadata } from "next";
import Link from "next/link";
import { Header } from "@/components/Header";
import { DossierView } from "@/components/DossierView";
import { sampleResult } from "@/lib/sample";

export const metadata: Metadata = { title: "Sample brief - PrepPilot" };

/** Public: src/proxy.ts lets signed-out visitors open this page. */
export default function SamplePage() {
  return (
    <>
      <Header />
      <main className="mx-auto w-full max-w-3xl flex-1 px-5 py-8">
        <p className="no-print mb-5 text-muted">
          This is a sample for a made-up company.{" "}
          <Link href="/" className="text-accent underline underline-offset-4">Make one for a real job</Link>
        </p>
        <DossierView result={sampleResult} />
      </main>
    </>
  );
}
