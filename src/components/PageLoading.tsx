import { Sign } from "./Sign";

/** Shown for a moment while a page checks who is signed in. The bar and the sign are where the page will have them. */
export function PageLoading() {
  return (
    <>
      <div className="site-header night h-[53px] border-b border-rule bg-paper" />
      <main className="flex-1">
        <Sign className="py-10">
          <p className="min-h-24 font-mono text-sm">Loading...</p>
        </Sign>
      </main>
    </>
  );
}
