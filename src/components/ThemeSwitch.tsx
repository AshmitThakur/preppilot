"use client";

import { useSyncExternalStore } from "react";

const page = () => document.documentElement;
const device = () => window.matchMedia("(prefers-color-scheme: dark)");

function savedTheme() {
  try {
    return localStorage.getItem("theme");
  } catch {
    return null; // storage can be turned off
  }
}

/** Tells React when the theme on <html> changes, and follows the device until a choice is saved. */
function watchTheme(onChange: () => void) {
  const observer = new MutationObserver(onChange);
  observer.observe(page(), { attributes: true, attributeFilter: ["data-theme"] });

  const media = device();
  const followDevice = () => {
    if (!savedTheme()) page().dataset.theme = media.matches ? "dark" : "light";
  };
  media.addEventListener("change", followDevice);
  return () => {
    observer.disconnect();
    media.removeEventListener("change", followDevice);
  };
}

const ICON = { "aria-hidden": true, viewBox: "0 0 16 16", stroke: "currentColor", strokeWidth: 1.5, strokeLinecap: "round", strokeLinejoin: "round" } as const;

function Sun({ className }: { className: string }) {
  return (
    <svg {...ICON} className={className}>
      <circle cx="8" cy="8" r="2.75" fill="currentColor" />
      <path d="M8 1v1.5M8 13.5V15M1 8h1.5M13.5 8H15M3.05 3.05l1.05 1.05M11.9 11.9l1.05 1.05M3.05 12.95l1.05-1.05M11.9 4.1l1.05-1.05" />
    </svg>
  );
}

function Moon({ className }: { className: string }) {
  return (
    <svg {...ICON} className={className}>
      <path d="M13.5 9.6A5.9 5.9 0 0 1 6.4 2.5a5.9 5.9 0 1 0 7.1 7.1Z" fill="currentColor" />
    </svg>
  );
}

/**
 * The light/dark switch, between a sun and a moon so nobody takes it for something else. The one in use is yellow.
 * The knob and the colours are set by CSS, so they are right even before React has loaded.
 */
export function ThemeSwitch() {
  const dark = useSyncExternalStore(watchTheme, () => page().dataset.theme === "dark", () => false);

  function toggle() {
    const next = dark ? "light" : "dark";
    page().dataset.theme = next;
    try {
      localStorage.setItem("theme", next);
    } catch {
      // Not saved, but the page still changes.
    }
  }

  return (
    <button
      type="button"
      role="switch"
      aria-checked={dark}
      aria-label="Dark mode"
      title={dark ? "Switch to light mode" : "Switch to dark mode"}
      onClick={toggle}
      className="flex cursor-pointer items-center gap-1 py-2 sm:gap-1.5"
    >
      <Sun className="size-4 text-mark dark:text-field" />
      <span className="flex h-6 w-10 items-center rounded-full border-2 border-ink p-0.5">
        <span className="knob size-4 rounded-full bg-ink dark:translate-x-4 dark:bg-mark" />
      </span>
      <Moon className="size-4 text-field dark:text-mark" />
    </button>
  );
}
