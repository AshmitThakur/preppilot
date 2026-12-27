/** Makes the .ics file behind "Add to calendar". Phones, Outlook, Apple and Google calendars can all open it. */
type Interview = { id: string; company: string; jobTitle?: string | null; at: string; link: string };

/** 2027-01-02T10:00:00.000Z -> 20270102T100000Z */
const stamp = (date: Date) => date.toISOString().replace(/[-:]|\.\d{3}/g, "");

/** Commas, semicolons, backslashes and new lines mean something in this format, so they need marking. */
const escape = (text: string) => text.replace(/[\\;,]/g, "\\$&").replace(/\r?\n|\r/g, "\\n");

/** The format allows 75 bytes a line. Longer ones carry on in the next line, after a space. */
function fold(line: string): string {
  const lines = [""];
  let size = 0;
  for (const letter of line) {
    const bytes = new TextEncoder().encode(letter).length;
    if (size + bytes > 74) {
      lines.push("");
      size = 0;
    }
    lines[lines.length - 1] += letter;
    size += bytes;
  }
  return lines.join("\r\n ");
}

const reminder = (before: string, text: string) => ["BEGIN:VALARM", "ACTION:DISPLAY", `DESCRIPTION:${escape(text)}`, `TRIGGER:-${before}`, "END:VALARM"];

export function interviewFile({ id, company, jobTitle, at, link }: Interview, now = new Date()): string {
  const start = new Date(at);
  const title = `Interview: ${company}`;
  return [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//PrepPilot//Interview//EN",
    "BEGIN:VEVENT",
    `UID:${id}@preppilot`, // the same every time, so a new date can replace the old one
    `SEQUENCE:${Math.floor(now.getTime() / 60_000)}`,
    `DTSTAMP:${stamp(now)}`,
    `DTSTART:${stamp(start)}`,
    `DTEND:${stamp(new Date(start.getTime() + 60 * 60_000))}`,
    `SUMMARY:${escape(title)}`,
    `DESCRIPTION:${escape(`${jobTitle ? `${jobTitle}\n` : ""}Your brief: ${link}`)}`,
    ...reminder("P1D", `${title} is tomorrow`),
    ...reminder("PT1H", `${title} is in one hour`),
    "END:VEVENT",
    "END:VCALENDAR",
    "",
  ].map(fold).join("\r\n");
}
