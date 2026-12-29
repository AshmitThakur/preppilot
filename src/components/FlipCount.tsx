"use client";

import { useState } from "react";
import { Letters } from "./Letters";

/** A number on split-flap tiles. It flips when it changes, and is still when the page opens. Not for screen readers. */
export function FlipCount({ value, max }: { value: number; max: number }) {
  const [shown, setShown] = useState({ value, before: value, turn: 0 });
  if (shown.value !== value) setShown({ value, before: shown.value, turn: shown.turn + 1 });

  const columns = String(max).length;
  const tiles = (n: number) => [...String(n).padStart(columns)];
  return (
    <span className="night inline-block text-ink" style={{ width: `${columns * 1.45}rem` }}>
      <span className="block dark:[--sheet:#31383b]">
        <Letters letters={tiles(shown.value)} before={tiles(shown.before)} turn={shown.turn} columns={columns} />
      </span>
    </span>
  );
}
