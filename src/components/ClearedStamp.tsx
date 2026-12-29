"use client";

import { useEffect, useRef, useState } from "react";
import { useReady } from "@/lib/ready";

type Props = { briefId: string | null; questions: string[]; savedReady?: number[] };

/** "CLEARED" across the boarding pass, once every question is ticked. */
export function ClearedStamp({ briefId, questions, savedReady }: Props) {
  const { ready } = useReady(briefId, questions, savedReady);
  const cleared = questions.length > 0 && ready.length === questions.length;
  const [before, setBefore] = useState(cleared); // stamped on an earlier visit, so it doesn't land again
  if (before && !cleared) setBefore(false);
  return cleared ? <Stamp lands={!before} /> : null;
}

/** The last tick is far below the pass, so the stamp waits until the pass is on the screen before it lands. */
function Stamp({ lands }: { lands: boolean }) {
  const stamp = useRef<HTMLParagraphElement>(null);
  const [seen, setSeen] = useState(!lands);

  useEffect(() => {
    if (seen) return;
    const watcher = new IntersectionObserver(([entry]) => entry.isIntersecting && setSeen(true), { threshold: 0.9 });
    watcher.observe(stamp.current!);
    return () => watcher.disconnect();
  }, [seen]);

  return (
    <p ref={stamp} className={`stamp stamp-pass ${seen ? (lands ? "stamp-lands" : "") : "opacity-0"}`}>
      Cleared
    </p>
  );
}
