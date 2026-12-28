/** The big sign across the top of a page: yellow by day, black with yellow letters by night. */
export function Sign({ children, tuck, className = "" }: { children: React.ReactNode; tuck?: boolean; className?: string }) {
  return (
    <div className={`sign no-print ${tuck ? "sign-tuck pb-28 sm:pb-36" : ""} ${className}`}>
      <div className="mx-auto w-full max-w-6xl px-5">{children}</div>
    </div>
  );
}

/** What comes under a sign made with `tuck`: it starts on the sign, like a pass held up against it. Not for paper. */
export function OnSign({ children }: { children: React.ReactNode }) {
  return <div className="no-print relative mx-auto -mt-20 w-full max-w-6xl px-5 sm:-mt-24">{children}</div>;
}
