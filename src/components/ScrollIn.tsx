"use client";

import { useLayoutEffect, useRef } from "react";

/**
 * Its parts come in gently the first time you scroll to them. Only parts that are still below the screen are hidden,
 * and only after this code runs, so without it (or on paper) everything is simply there. See .scroll-in in globals.css.
 */
export function ScrollIn({ children, className }: { children: React.ReactNode; className: string }) {
  const box = useRef<HTMLDivElement>(null);

  useLayoutEffect(() => {
    const below = [...box.current!.children].filter((part) => part.getBoundingClientRect().top > window.innerHeight);
    const show = (part: Element) => part.removeAttribute("data-below");
    const watcher = new IntersectionObserver(
      (entries) => {
        for (const { isIntersecting, target } of entries) {
          if (!isIntersecting) continue;
          show(target);
          watcher.unobserve(target); // once is enough
        }
      },
      { rootMargin: "0px 0px -8% 0px" },
    );
    for (const part of below) {
      part.setAttribute("data-below", "");
      watcher.observe(part);
    }
    return () => {
      watcher.disconnect();
      below.forEach(show);
    };
  }, []);

  return <div ref={box} className={`scroll-in ${className}`}>{children}</div>;
}
