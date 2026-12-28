import Link from "next/link";
import { Header } from "@/components/Header";
import { Sign } from "@/components/Sign";

/** Shown for a wrong address, or a brief that doesn't exist or belongs to someone else. */
export default function NotFound() {
  return (
    <>
      <Header />
      <main className="flex-1">
        <Sign className="py-10 sm:py-16">
          <h1 className="headline text-5xl sm:text-7xl">We couldn&apos;t find that page</h1>
          <p className="mt-3 text-lg">The link may be wrong, or the brief may belong to another account.</p>
          <p className="mt-6 flex flex-wrap items-center gap-x-5 gap-y-3">
            <Link href="/history" className="btn-main">See your interviews</Link>
            <Link href="/" className="text-link py-1 font-semibold">Make a new brief</Link>
          </p>
        </Sign>
      </main>
    </>
  );
}
