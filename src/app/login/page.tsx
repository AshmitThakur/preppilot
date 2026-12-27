"use client";

import { Suspense, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

/** /auth/callback sends people here with ?error=link when their sign-in link didn't work. */
function LinkError() {
  if (useSearchParams().get("error") !== "link") return null;
  return (
    <p className="text-sm text-warn">
      That sign-in link didn&apos;t work. It may have expired, or been opened in a different browser. Ask for a new
      one below.
    </p>
  );
}

function explain(error: unknown) {
  const { status, name } = (error ?? {}) as { status?: number; name?: string };
  if (status === 429) return "Too many sign-in emails were sent. Wait an hour, then try again.";
  if (name === "AuthRetryableFetchError") return "Couldn't reach the sign-in service. Check your internet and try again.";
  return "Couldn't send the link. Check the email address and try again.";
}

export default function LoginPage() {
  const [email, setEmail] = useState("");
  const [status, setStatus] = useState<"idle" | "sending" | "sent" | "error">("idle");
  const [message, setMessage] = useState("");

  async function sendLink(e: React.FormEvent) {
    e.preventDefault();
    setStatus("sending");
    try {
      const { error } = await createClient().auth.signInWithOtp({
        email,
        options: { emailRedirectTo: `${window.location.origin}/auth/callback` },
      });
      if (error) throw error;
      setStatus("sent");
    } catch (error) {
      console.error("sign-in failed:", error);
      setStatus("error");
      setMessage(explain(error));
    }
  }

  return (
    <main className="flex flex-1 items-center justify-center px-5 py-16">
      <div className="w-full max-w-md">
        <h1 className="text-4xl font-semibold tracking-tight">PrepPilot</h1>
        <p className="mt-3 text-muted">
          Paste a job description. Get a one-page brief on the company, the role, and what they&apos;ll ask you.
        </p>

        {status === "sent" ? (
          <div className="mt-8 rounded-lg border border-rule bg-sheet p-5">
            <p className="font-medium">Check your inbox.</p>
            <p className="mt-1 text-sm text-muted">
              We sent a sign-in link to {email}. Open it in this same browser.
            </p>
          </div>
        ) : (
          <form onSubmit={sendLink} className="mt-8 space-y-3">
            {status === "idle" ? (
              <Suspense fallback={null}>
                <LinkError />
              </Suspense>
            ) : null}
            <label htmlFor="email" className="block text-sm font-medium">Email</label>
            <input
              id="email"
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              className="w-full rounded-md border border-rule bg-sheet px-3 py-2.5 outline-none focus:border-accent"
            />
            <button
              disabled={status === "sending"}
              className="w-full rounded-md bg-accent px-4 py-2.5 font-medium text-white disabled:opacity-60"
            >
              {status === "sending" ? "Sending link..." : "Email me a sign-in link"}
            </button>
            {status === "error" ? <p role="alert" className="text-sm text-warn">{message}</p> : null}
          </form>
        )}

        <p className="mt-8">
          <Link href="/sample" className="inline-block py-2 text-accent underline underline-offset-4">See a sample brief</Link>
        </p>
      </div>
    </main>
  );
}
