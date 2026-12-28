"use client";

import { useLayoutEffect, useRef } from "react";
import { cutOut } from "@/lib/pushback";

type Props = {
  text: string;
  claim?: string; // their weakest claim, in their own words
  shown?: boolean; // false while the claim is known but not challenged yet
  arrives?: boolean; // the yellow also reaches in when this starts out shown
};

/** Each word on its own, so each can move from where it was said. */
const Words = ({ text }: { text: string }) =>
  text.split(/\s+/).map((word, i) => (
    <span key={i}>
      {i ? " " : ""}
      <span className="word">{word}</span>
    </span>
  ));

/**
 * What somebody said, with their weakest claim marked where they said it. The yellow comes out of the interviewer's
 * wall, which has to be right next to this (at the left on a wide screen, above on a phone).
 *
 * When `shown` turns true, the yellow reaches in and the claim moves out of its sentence. For that, the text is on the
 * page twice: as it was said, and with the claim on its own line. Only one can be seen. We measure where every word of
 * the claim was in the first one, and globals.css moves it from there. All of it takes 0.75 seconds.
 */
export function Challenge({ text, claim, shown = !!claim, arrives }: Props) {
  const box = useRef<HTMLDivElement>(null);
  const wasShown = useRef(shown && !arrives);
  const parts = claim ? cutOut(claim, text) : null;
  const isShown = shown && !!parts;

  useLayoutEffect(() => {
    const element = box.current;
    if (!element || wasShown.current === isShown) return;
    wasShown.current = isShown;
    if (!isShown) return;

    const words = (part: string) => [...element.querySelectorAll<HTMLElement>(`[data-part="${part}"] .word`)];
    const said = words("said");
    const moved = words("claim");
    const before = said.map((word) => word.getBoundingClientRect());
    const after = moved.map((word) => word.getBoundingClientRect());

    // Words that share a line in both places slide over together. The others, if there are any, fade out and in, so no
    // word has to cross another one.
    const lines = before.map((place, i) => `${place.top} ${after[i].top}`);
    const count = (line: string) => lines.filter((other) => other === line).length;
    const slides = lines.reduce((most, line) => (count(line) > count(most) ? line : most));
    moved.forEach((word, i) => {
      if (lines[i] === slides) {
        word.style.setProperty("--from-x", `${before[i].left - after[i].left}px`);
        word.style.setProperty("--from-y", `${before[i].top - after[i].top}px`);
      } else {
        said[i].dataset.fades = "";
        word.dataset.fades = "";
      }
    });
    element.dataset.arrives = "";
  }, [isShown]);

  // Long answers get smaller letters, so more of them fits.
  const size = text.length < 260 ? "text-xl leading-normal sm:text-[1.65rem] sm:leading-[1.45]" : text.length < 700 ? "text-lg sm:text-xl" : "text-base sm:text-lg";

  return (
    <div ref={box} className={`challenge wrap-anywhere grid whitespace-pre-line ${size}`}>
      <p className={isShown ? "invisible" : ""}>
        {parts ? (
          <>
            {parts.before} <span data-part="said"><Words text={parts.claim} /></span> <span className="challenge-rest">{parts.after}</span>
          </>
        ) : (
          text
        )}
      </p>
      {parts ? (
        <div className={isShown ? "" : "invisible"}>
          <p className="challenge-before">{parts.before}</p>
          <p className="challenge-claim">
            <mark data-part="claim"><Words text={parts.claim} /></mark>
          </p>
          {parts.after ? <p className="challenge-after">{parts.after}</p> : null}
        </div>
      ) : null}
    </div>
  );
}
