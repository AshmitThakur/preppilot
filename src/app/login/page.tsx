"use client";

import { Suspense, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { Header } from "@/components/Header";

/** /auth/callback sends people here with ?error=link when their sign-in link didn't work. */
function LinkError() {
  if (useSearchParams().get("error") !== "link") return null;
  return (
    <p className="problem">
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
    <>
      <Header />
      <main className="mx-auto w-full max-w-md flex-1 px-5 py-12 sm:py-20">
        <h1 className="headline text-4xl sm:text-5xl">Sign in</h1>
        <p className="mt-3 text-lg">We email you a link. No password needed.</p>

        {status === "sent" ? (
          <div role="status" className="wrap-anywhere mt-8 overflow-hidden rounded-xl bg-sheet">
            <p className="bg-mark px-5 py-2 font-mono text-sm text-on-mark">Link sent</p>
            <p className="p-5">
              <span className="font-semibold">Check your inbox.</span> We sent a sign-in link to {email}. Open it in this
              same browser.
            </p>
          </div>
        ) : (
          <form onSubmit={sendLink} className="mt-8 space-y-4">
            {status === "idle" ? (
              <Suspense fallback={null}>
                <LinkError />
              </Suspense>
            ) : null}
            <label htmlFor="email" className="mb-1.5 block font-semibold">Email</label>
            <input
              id="email"
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              className="field"
            />
            <button
              disabled={status === "sending"}
              className="btn-main w-full text-lg"
            >
              {status === "sending" ? "Sending link..." : "Email me a sign-in link"}
            </button>
            {status === "error" ? <p role="alert" className="problem">{message}</p> : null}
          </form>
        )}

        <p className="mt-8">
          <Link href="/sample" className="text-link inline-block py-2">See a sample brief</Link>
        </p>
      </main>
    </>
  );
}
