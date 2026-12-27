import Link from "next/link";

export function Header({ email }: { email?: string | null }) {
  return (
    <header className="no-print border-b border-rule bg-paper">
      <div className="mx-auto flex max-w-6xl items-center justify-between px-5 py-2">
        <Link href="/" className="text-xl font-semibold tracking-tight">
          PrepPilot
        </Link>
        {email ? (
          <nav className="flex items-center gap-5 text-sm">
            <Link href="/" className="py-2 hover:text-accent">New brief</Link>
            <Link href="/history" className="py-2 hover:text-accent">History</Link>
            <form action="/auth/signout" method="post">
              <button className="py-2 text-muted hover:text-ink" title={email}>Sign out</button>
            </form>
          </nav>
        ) : null}
      </div>
    </header>
  );
}
