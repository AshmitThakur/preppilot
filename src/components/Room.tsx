"use client";

import { useLayoutEffect, useRef } from "react";
import { Icon } from "./icons";

type Props = {
  label: string; // what this screen is, such as "Pushback 1 of 2"
  heading: string; // the interviewer's words, or what to fix
  above?: string; // a few words above the heading
  wallTop?: React.ReactNode;
  wall?: React.ReactNode; // under the heading
  children: React.ReactNode; // your side
  onLeave: () => void;
};

/** Long questions get smaller letters, so they still fit on the wall. */
const sizeOf = (text: string) =>
  text.length <= 70 ? "text-[2.6rem] sm:text-6xl xl:text-[4.25rem]" : text.length <= 105 ? "text-4xl sm:text-5xl" : "text-[1.7rem] sm:text-4xl";

/**
 * The interview room: the whole screen, with nothing else on it. The yellow wall is the interviewer, in both themes,
 * and the other side is you. It is a real dialog, so the keyboard stays inside it and Escape leaves.
 */
export function Room({ label, heading, above, wallTop, wall, children, onLeave }: Props) {
  const dialog = useRef<HTMLDialogElement>(null);
  const title = useRef<HTMLHeadingElement>(null);

  // Closing it before it is taken off the page gives the focus back to the button that opened it.
  useLayoutEffect(() => {
    const element = dialog.current;
    element?.showModal();
    return () => element?.close();
  }, []);

  // The interviewer's new words get the focus, so a screen reader reads them out and nobody has to look for them.
  useLayoutEffect(() => {
    title.current?.focus({ preventScroll: true });
    dialog.current?.scrollTo(0, 0);
  }, [heading]);

  return (
    <dialog
      ref={dialog}
      aria-labelledby="room-title"
      onCancel={(e) => {
        e.preventDefault();
        onLeave();
      }}
      onClose={() => {
        if (!dialog.current?.open) onLeave();
      }}
      className="room no-print"
    >
      <div className="grid min-h-full grid-cols-[minmax(0,1fr)] grid-rows-[auto_minmax(0,1fr)] lg:h-full lg:grid-cols-2 lg:grid-rows-1">
        <section className="wall flex flex-col px-5 pb-6 sm:px-10 lg:px-16 lg:pb-10">
          <div className="flex h-14 items-center gap-2 pr-24 font-mono text-sm lg:pr-0">
            <p className="font-bold whitespace-nowrap max-[23rem]:text-xs">{label}</p>
            <div className="ml-auto">{wallTop}</div>
          </div>
          <div className="pt-3 lg:my-auto lg:py-6">
            {above ? <p className="mb-2 text-lg font-bold sm:text-xl">{above}</p> : null}
            <h2 id="room-title" ref={title} tabIndex={-1} key={heading} className={`asked headline wrap-anywhere outline-none ${sizeOf(heading)}`}>
              {heading}
            </h2>
            {wall}
          </div>
        </section>

        <section aria-label="Your side" className="flex min-h-0 flex-col">{children}</section>
      </div>

      {/* Always in the same corner: over the wall on a phone, over your side on a wide screen. */}
      <button type="button" onClick={onLeave} className="leave">
        Leave
        <Icon name="close" className="size-4" />
      </button>
    </dialog>
  );
}

/** The part of your side with what you said. It scrolls by itself when the answer is long. */
export function Said({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="said flex min-h-0 flex-col overflow-x-clip lg:flex-1 lg:overflow-y-auto lg:pt-14">
      <div className="py-5 sm:py-8 lg:my-auto">
        <p className="mb-3 font-mono text-sm text-muted">{title}</p>
        {children}
      </div>
    </div>
  );
}
