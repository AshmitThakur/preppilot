"use client";

import { useEffect, useRef, useState } from "react";

const STEP_MS = 70; // one new bar this often
const HEARD = 0.2; // louder than an empty room

/**
 * Bars that move with the real microphone: the newest sound is on the right, and silence is a flat dash. For people
 * who ask for less motion the bars stay flat, and the words underneath say the same thing. `children` goes next to those.
 */
export function Waveform({ level, className = "h-24", children }: { level: () => number; className?: string; children?: React.ReactNode }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const [heard, setHeard] = useState(false);

  useEffect(() => {
    const element = canvas.current;
    const pen = element?.getContext("2d");
    if (!element || !pen) return;

    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const bars: number[] = []; // the newest is last
    let last = performance.now();
    let frame = 0;

    const draw = (now: number) => {
      const loudness = level();
      if (loudness > HEARD) setHeard(true);
      for (; now - last >= STEP_MS; last += STEP_MS) bars.push(loudness);

      const { clientWidth: width, clientHeight: height } = element;
      const sharp = window.devicePixelRatio;
      if (element.width !== Math.round(width * sharp) || element.height !== Math.round(height * sharp)) {
        element.width = Math.round(width * sharp);
        element.height = Math.round(height * sharp);
      }
      pen.setTransform(sharp, 0, 0, sharp, 0, 0);
      pen.clearRect(0, 0, width, height);
      pen.fillStyle = getComputedStyle(element).color;

      const [bar, gap] = width < 480 ? [6, 5] : [8, 6];
      const count = Math.ceil(width / (bar + gap)) + 1;
      bars.splice(0, bars.length - count);
      const slide = still ? 0 : ((now - last) / STEP_MS) * (bar + gap); // so it glides instead of jumping
      for (let i = 0; i < count; i++) {
        const loud = still ? 0 : (bars[bars.length - 1 - i] ?? 0);
        const tall = Math.max(4, loud * height);
        pen.fillRect(width - bar - i * (bar + gap) - slide + bar + gap, (height - tall) / 2, bar, tall);
      }
      frame = requestAnimationFrame(draw);
    };
    frame = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(frame);
  }, [level]);

  return (
    <>
      <canvas ref={canvas} aria-hidden className={`block w-full ${className}`} />
      <div className="mt-2 flex flex-wrap justify-between gap-x-6 font-mono text-sm">
        <p role="status">{heard ? "We can hear you" : "Listening..."}</p>
        {children}
      </div>
    </>
  );
}
