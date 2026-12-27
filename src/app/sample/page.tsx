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
      <Header signedOut />
      <main className="mx-auto w-full max-w-6xl flex-1 px-5 py-8">
        <p className="no-print mb-8">
          This is a sample for a made-up company.{" "}
          <Link href="/" className="text-link inline-block py-1">Make one for a real job</Link>
        </p>
        <DossierView result={sampleResult} isSample />
      </main>
    </>
  );
}
