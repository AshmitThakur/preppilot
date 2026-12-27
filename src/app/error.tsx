"use client"; // Next.js needs error pages to run in the browser

import { useEffect } from "react";
import { Header } from "@/components/Header";

/** Shown when a page fails to load, for example when the database can't be reached. */
export default function ErrorPage({ error, retry }: { error: unknown; retry: () => void }) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <>
      <Header />
      <main className="mx-auto w-full max-w-3xl flex-1 px-5 py-16">
        <h1 className="text-3xl font-semibold tracking-tight">This page couldn&apos;t load</h1>
        <p className="mt-3 text-muted">Something went wrong on our side. Try again in a minute.</p>
        <button onClick={() => retry()} className="mt-6 rounded-md bg-accent px-4 py-2.5 font-medium text-white">
          Try again
        </button>
      </main>
    </>
  );
}
