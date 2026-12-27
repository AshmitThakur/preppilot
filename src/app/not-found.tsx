import Link from "next/link";
import { Header } from "@/components/Header";

/** Shown for a wrong address, or a brief that doesn't exist or belongs to someone else. */
export default function NotFound() {
  return (
    <>
      <Header />
      <main className="mx-auto w-full max-w-3xl flex-1 px-5 py-16">
        <h1 className="text-3xl font-semibold tracking-tight">We couldn&apos;t find that page</h1>
        <p className="mt-3 text-muted">The link may be wrong, or the brief may belong to another account.</p>
        <p className="mt-6 flex gap-5">
          <Link href="/history" className="text-accent underline underline-offset-4">See your briefs</Link>
          <Link href="/" className="text-accent underline underline-offset-4">Make a new one</Link>
        </p>
      </main>
    </>
  );
}
