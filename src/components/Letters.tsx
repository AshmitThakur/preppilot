import { useSyncExternalStore } from "react";
import { PHONE_COLUMNS, WIDE_COLUMNS } from "@/lib/board";

const wideScreen = () => window.matchMedia("(min-width: 40rem)");

function watchWidth(onChange: () => void) {
  const media = wideScreen();
  media.addEventListener("change", onChange);
  return () => media.removeEventListener("change", onChange);
}

/** How many letters fit across the screen. */
export const useColumns = () =>
  useSyncExternalStore(watchWidth, () => (wideScreen().matches ? WIDE_COLUMNS : PHONE_COLUMNS), () => PHONE_COLUMNS);

type Props = {
  letters: string[];
  before: string[]; // what the board showed until now
  turn: number; // goes up with every change
  columns: number;
  headed?: boolean; // the first row is a heading, in yellow
  quick?: boolean; // the letters change almost together, not in a slow wave
};

/** Split-flap letters, like a departure board. Not for screen readers, so the same words must be somewhere else too. */
export function Letters({ letters, before, turn, columns, headed, quick }: Props) {
  return (
    <div aria-hidden className="board">
      <div className="board-tiles" style={{ "--columns": columns } as React.CSSProperties}>
        {letters.map((letter, i) => (
          <Tile
            key={`${columns}-${i}`}
            turn={turn}
            letter={letter}
            before={before[i] ?? " "}
            delay={quick ? (i % columns) * 2 : (i % columns) * 14 + Math.floor(i / columns) * 60}
            yellow={headed && i < columns}
          />
        ))}
      </div>
    </div>
  );
}

type TileProps = { turn: number; letter: string; before: string; delay: number; yellow?: boolean };

/** One letter. When it changes, the top half of the old letter falls and the bottom half of the new one lands. */
function Tile({ turn, letter, before, delay, yellow }: TileProps) {
  return (
    <span className={`tile ${yellow ? "text-mark" : ""}`} style={{ "--delay": `${delay}ms` } as React.CSSProperties}>
      <span>{letter}</span>
      {letter !== before ? (
        <span key={turn} className="contents">
          <span className="tile-old">{before}</span>
          <span className="tile-fall">{before}</span>
          <span className="tile-land">{letter}</span>
        </span>
      ) : null}
    </span>
  );
}
