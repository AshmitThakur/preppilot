import Link from "next/link";
import { ThemeSwitch } from "./ThemeSwitch";

const LINK = "py-2 underline-offset-4 hover:underline";

/** The bar at the top of every page. It is dark in both themes, like a hanging airport sign. */
export function Header({ email, signedOut }: { email?: string | null; signedOut?: boolean }) {
  return (
    <header className="no-print night border-b border-rule bg-paper text-ink">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-x-4 px-5 py-1.5">
        <Link href="/" className="headline py-1 text-xl sm:text-2xl">
          PrepPilot
        </Link>
        <nav className="flex items-center gap-3 text-sm sm:gap-6 sm:text-base">
          {email ? (
            <>
              <Link href="/" className={LINK}>New brief</Link>
              <Link href="/history" className={LINK}>History</Link>
              <form action="/auth/signout" method="post">
                <button className={`${LINK} cursor-pointer`} title={email}>Sign out</button>
              </form>
            </>
          ) : null}
          {signedOut ? <Link href="/login" className={LINK}>Sign in</Link> : null}
          <ThemeSwitch />
        </nav>
      </div>
    </header>
  );
}
