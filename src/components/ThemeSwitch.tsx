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

/** The light/dark switch. The knob is placed by CSS, so it is right even before React has loaded. */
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
    <button type="button" role="switch" aria-checked={dark} aria-label="Dark mode" onClick={toggle} className="cursor-pointer py-2">
      <span className="flex h-6 w-10 items-center rounded-full border-2 border-ink p-0.5">
        <span className="size-4 rounded-full bg-ink dark:translate-x-4 dark:bg-mark" />
      </span>
    </button>
  );
}
