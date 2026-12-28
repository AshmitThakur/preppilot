import { useEffect, useState } from "react";

/** False at first, then true after `ms`, and again for every new `key`. People who ask for less motion don't wait. */
export function useAfter(ms: number, key: string | number = 0): boolean {
  const [done, setDone] = useState<string | number | null>(null);
  useEffect(() => {
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const timer = setTimeout(() => setDone(key), still ? 0 : ms);
    return () => clearTimeout(timer);
  }, [ms, key]);
  return done === key;
}
