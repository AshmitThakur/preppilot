import { describe, expect, it } from "vitest";
import { readResume } from "./resume";

const RESUME = "Asha Rao. Built two React projects, writes SQL and automated tests, and fixed bugs for a college fest site.";
const UNREADABLE = "Couldn't read this PDF. Try a text-based one, not a scan.";

/** Builds a tiny but real PDF with the given text on every page. */
function pdf(text: string, pages = 1): string {
  const kids = Array.from({ length: pages }, (_, i) => `${4 + i * 2} 0 R`).join(" ");
  const objects = [
    "<< /Type /Catalog /Pages 2 0 R >>",
    `<< /Type /Pages /Kids [${kids}] /Count ${pages} >>`,
    "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>",
  ];
  // 120 letters to a line, because the reader ignores text that runs off the page.
  const lines = text.match(/.{1,120}/g) ?? [];
  const stream = `BT /F1 8 Tf 20 700 Td ${lines.map((line) => `(${line}) Tj 0 -5 Td`).join(" ")} ET`;
  for (let i = 0; i < pages; i++) {
    objects.push(
      `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Contents ${5 + i * 2} 0 R /Resources << /Font << /F1 3 0 R >> >> >>`,
      `<< /Length ${stream.length} >>\nstream\n${stream}\nendstream`,
    );
  }
  let out = "%PDF-1.4\n";
  const offsets = objects.map((object, i) => {
    const offset = out.length;
    out += `${i + 1} 0 obj\n${object}\nendobj\n`;
    return offset;
  });
  const xref = out.length;
  out += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`;
  out += offsets.map((offset) => `${String(offset).padStart(10, "0")} 00000 n \n`).join("");
  return `${out}trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF`;
}

function file(content: string, type = "application/pdf") {
  return new File([content], "resume.pdf", { type });
}

describe("readResume", () => {
  it("reads the text out of a PDF", async () => {
    expect(await readResume(file(pdf(RESUME)))).toEqual({ text: RESUME, problem: null });
  });

  it("refuses a file that isn't a PDF", async () => {
    expect(await readResume(file("hello", "text/plain"))).toEqual({ text: null, problem: "Resume must be a PDF." });
  });

  it("goes by what is in the file, not its label", async () => {
    expect((await readResume(file(pdf(RESUME), ""))).text).toBe(RESUME);
    expect((await readResume(file("hello", "application/pdf"))).problem).toBe("Resume must be a PDF.");
  });

  it("refuses a PDF with more than 20 pages", async () => {
    expect((await readResume(file(pdf(RESUME, 20)))).problem).toBeNull();
    expect((await readResume(file(pdf(RESUME, 21)))).problem).toBe("Resume must be 20 pages or fewer.");
  });

  it("refuses a file over 4 MB", async () => {
    const big = file("x".repeat(4 * 1024 * 1024 + 1));
    expect((await readResume(big)).problem).toBe("Resume PDF must be under 4 MB.");
  });

  it("explains when there is no text, as in a scan", async () => {
    expect(await readResume(file(pdf("")))).toEqual({ text: null, problem: UNREADABLE });
  });

  it("explains when the PDF is broken", async () => {
    expect(await readResume(file("%PDF-1.4 broken"))).toEqual({ text: null, problem: UNREADABLE });
  });

  it("keeps at most 12,000 characters", async () => {
    expect((await readResume(file(pdf("word ".repeat(3000))))).text).toHaveLength(12_000);
  });
});
