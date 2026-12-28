/** Simple line drawings, like the pictures on airport signs. They always sit next to a word, so they are hidden from screen readers. */
const DRAWINGS = {
  mic: "M9 5.5a3 3 0 0 1 6 0v5a3 3 0 0 1-6 0zM5 11a7 7 0 0 0 14 0M12 18v3.5",
  arrow: "M4 12h15M12.5 5l7 7-7 7",
  back: "M20 12H5M11.5 5l-7 7 7 7",
  close: "M5.5 5.5l13 13M18.5 5.5l-13 13",
  sound: "M4 9.5v5h3.5l4.5 4v-13l-4.5 4zM15.5 9a4 4 0 0 1 0 6M18 6.5a8 8 0 0 1 0 11",
  muted: "M4 9.5v5h3.5l4.5 4v-13l-4.5 4zM16 9.5l5 5M21 9.5l-5 5",
  stop: "M7 7h10v10H7z",
};

export function Icon({ name, className = "size-5" }: { name: keyof typeof DRAWINGS; className?: string }) {
  return (
    <svg aria-hidden viewBox="0 0 24 24" fill={name === "stop" ? "currentColor" : "none"} stroke="currentColor" strokeWidth="2" className={`shrink-0 ${className}`}>
      <path d={DRAWINGS[name]} />
    </svg>
  );
}
