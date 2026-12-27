/** A date like "27 Dec 2026", in Indian time wherever the code runs. The server's own clock is on UTC. */
export function formatDate(date: Date, month: "short" | "long"): string {
  return date.toLocaleDateString("en-IN", { day: "numeric", month, year: "numeric", timeZone: "Asia/Kolkata" });
}
