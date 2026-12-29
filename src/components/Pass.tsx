import { ViewTransition } from "react";

type Props = { children: React.ReactNode; stub: React.ReactNode; still?: boolean };

/**
 * The boarding pass. The same card is filled in on the New brief page and waits while the brief is made. Because it has
 * one name there, the browser moves it from one screen to the next. `still` is for a pass that doesn't travel: the one
 * at the top of the brief is printed fresh instead.
 */
export function Pass({ children, stub, still }: Props) {
  const card = (
    <div className="pass wrap-anywhere">
      <div className="pass-main">{children}</div>
      <div className="pass-stub">{stub}</div>
    </div>
  );
  return still ? card : <ViewTransition name="pass" share="travel" default="none">{card}</ViewTransition>;
}

/** Long names get smaller letters, so they still fit on one line when that is possible. */
export const fitName = (name: string) => ({ "--letters": Math.max(name.length, 6) }) as React.CSSProperties;

/** A small name with something under it. */
export function PassField({ name, children }: { name: string; children: React.ReactNode }) {
  return (
    <div className="min-w-0">
      <dt className="font-mono text-sm text-muted">{name}</dt>
      <dd className="mt-0.5 text-lg leading-snug font-semibold sm:text-xl">{children}</dd>
    </div>
  );
}
