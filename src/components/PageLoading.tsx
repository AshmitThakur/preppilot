/** Shown for a moment while a page checks who is signed in. It keeps the dark bar in place and doesn't move. */
export function PageLoading() {
  return (
    <>
      <div className="night h-[53px] border-b border-rule bg-paper" />
      <main className="mx-auto w-full max-w-6xl flex-1 px-5 py-8">
        <p className="font-mono text-sm text-muted">Loading...</p>
      </main>
    </>
  );
}
