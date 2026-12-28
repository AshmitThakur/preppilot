import Link from "next/link";
import { ThemeSwitch } from "./ThemeSwitch";

const LINK = "py-2 underline-offset-4 hover:underline";

/**
 * The bar at the top of every page. It is dark in both themes, like a hanging airport sign.
 * The theme switch has nothing to do with signing in or out, so there is a line between them. On a small phone the
 * links get their own row, and the switch stays up by the name.
 */
export function Header({ email, signedOut }: { email?: string | null; signedOut?: boolean }) {
  return (
    <header className="site-header no-print night border-b border-rule bg-paper text-ink">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-x-3 px-5 py-1.5 sm:gap-x-6">
        <Link href="/" className="headline mr-auto py-1 text-xl sm:text-2xl">
          PrepPilot
        </Link>
        {email ? (
          <nav className="flex items-center gap-5 text-sm max-[27rem]:order-last max-[27rem]:w-full sm:gap-6 sm:text-base">
            <Link href="/" className={LINK}>New brief</Link>
            <Link href="/history" className={LINK}>History</Link>
            <form action="/auth/signout" method="post">
              <button className={`${LINK} cursor-pointer`} title={email}>Sign out</button>
            </form>
          </nav>
        ) : null}
        {signedOut ? (
          <nav className="text-sm sm:text-base">
            <Link href="/login" className={LINK}>Sign in</Link>
          </nav>
        ) : null}
        {email || signedOut ? <span aria-hidden className={`h-6 w-px bg-field ${email ? "max-[27rem]:hidden" : ""}`} /> : null}
        <ThemeSwitch />
      </div>
    </header>
  );
}
