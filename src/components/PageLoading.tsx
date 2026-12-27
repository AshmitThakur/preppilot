/** Shown for a moment while a page checks who is signed in. */
export function PageLoading() {
  return (
    <main className="mx-auto w-full max-w-6xl flex-1 px-5 py-8">
      <div className="h-8 w-48 animate-pulse rounded bg-rule" />
      <div className="mt-6 h-64 animate-pulse rounded-lg bg-rule/60" />
    </main>
  );
}
