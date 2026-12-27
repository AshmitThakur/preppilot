import Link from "next/link";

export function Header({ email, signedOut }: { email?: string | null; signedOut?: boolean }) {
  return (
    <header className="no-print border-b border-rule bg-paper">
      <div className="mx-auto flex max-w-6xl items-center justify-between px-5 py-2">
        <Link href="/" className="headline text-xl">
          PrepPilot
        </Link>
        {email ? (
          <nav className="flex items-center gap-5 text-sm">
            <Link href="/" className="py-2 underline-offset-4 hover:underline">New brief</Link>
            <Link href="/history" className="py-2 underline-offset-4 hover:underline">History</Link>
            <form action="/auth/signout" method="post">
              <button className="py-2 cursor-pointer text-muted underline-offset-4 hover:text-ink hover:underline" title={email}>Sign out</button>
            </form>
          </nav>
        ) : null}
        {signedOut ? (
          <Link href="/login" className="py-2 underline-offset-4 hover:underline">Sign in</Link>
        ) : null}
      </div>
    </header>
  );
}
