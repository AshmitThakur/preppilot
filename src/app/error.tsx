"use client"; // Next.js needs error pages to run in the browser

import { useEffect } from "react";
import { Header } from "@/components/Header";
import { Sign } from "@/components/Sign";

/** Shown when a page fails to load, for example when the database can't be reached. */
export default function ErrorPage({ error, retry }: { error: unknown; retry: () => void }) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <>
      <Header />
      <main className="flex-1">
        <Sign className="py-10 sm:py-16">
          <h1 className="headline text-5xl sm:text-7xl">This page couldn&apos;t load</h1>
          <p className="mt-3 text-lg">Something went wrong on our side. Try again in a minute.</p>
          <button onClick={() => retry()} className="btn-main mt-6">
            Try again
          </button>
        </Sign>
      </main>
    </>
  );
}
