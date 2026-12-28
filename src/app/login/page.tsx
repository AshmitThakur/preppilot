"use client";

import { Suspense, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { Header } from "@/components/Header";
import { Pass } from "@/components/Pass";
import { OnSign, Sign } from "@/components/Sign";

/** /auth/callback sends people here with ?error=link when Google or an email link didn't sign them in. */
function LinkError() {
  if (useSearchParams().get("error") !== "link") return null;
  return (
    <p className="problem">
      You&apos;re not signed in yet. If you used an email link, it may have expired or been opened in a different
      browser. Try again below.
    </p>
  );
}

function explain(error: unknown) {
  const { status, name, code } = (error ?? {}) as { status?: number; name?: string; code?: string };
  if (status === 429) return "Too many sign-in emails were sent. Use Google, or try again in an hour.";
  // Supabase's built-in email only sends to our own team until we connect a real email sender.
  if (code === "email_address_not_authorized") return "We can't email this address yet. Use Continue with Google instead.";
  if (name === "AuthRetryableFetchError") return "Couldn't reach the sign-in service. Check your internet and try again.";
  return "Couldn't send the link. Check the email address and try again.";
}

const returnTo = () => `${window.location.origin}/auth/callback`;

/** Leaves for Google. Afterwards Supabase sends the person to /auth/callback, the same as an email link. */
async function continueWithGoogle() {
  await createClient().auth.signInWithOAuth({ provider: "google", options: { redirectTo: returnTo() } });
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
        options: { emailRedirectTo: returnTo() },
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
      <main className="flex-1 pb-14">
        <Sign tuck className="pt-8 sm:pt-12">
          <h1 className="headline text-6xl sm:text-7xl">Sign in</h1>
          <p className="mt-2 text-lg sm:text-xl">Use Google, or get a link by email. No password needed.</p>
        </Sign>
        <OnSign>
          <Pass
            still
            stub={
              <>
                <p className="font-mono text-sm text-muted">Not sure yet?</p>
                <p className="mt-1">
                  <Link href="/sample" className="text-link inline-block py-2 text-lg font-semibold">See a sample brief</Link>
                </p>
              </>
            }
          >
            <div className="max-w-md">
              <div className="space-y-4">
                {status === "idle" ? (
                  <Suspense fallback={null}>
                    <LinkError />
                  </Suspense>
                ) : null}
                <button
                  type="button"
                  onClick={continueWithGoogle}
                  className="btn-plain flex w-full items-center justify-center gap-3 py-3 text-lg"
                >
                  <GoogleLogo />
                  Continue with Google
                </button>
                <p className="text-center text-muted">or</p>
              </div>

              {status === "sent" ? (
                <div role="status" className="wrap-anywhere mt-4 overflow-hidden rounded-xl border border-rule">
                  <p className="bg-mark px-5 py-2 font-mono text-sm text-on-mark">Link sent</p>
                  <p className="p-5">
                    <span className="font-semibold">Check your inbox.</span> We sent a sign-in link to {email}. Open it in this
                    same browser.
                  </p>
                </div>
              ) : (
                <form onSubmit={sendLink} className="mt-4 space-y-4">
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
            </div>
          </Pass>
          <p className="mt-5 text-muted">
            Before you sign in, you can read{" "}
            <Link href="/privacy" className="text-link inline-block py-2">what we save and who else gets it</Link>.
          </p>
        </OnSign>
      </main>
    </>
  );
}

/** Google asks that its logo keeps these four colours. */
function GoogleLogo() {
  return (
    <svg viewBox="0 0 48 48" aria-hidden="true" className="size-5 shrink-0">
      <path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z" />
      <path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z" />
      <path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z" />
      <path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z" />
    </svg>
  );
}
