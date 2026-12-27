import { extractText, getDocumentProxy } from "unpdf";
import { MAX_RESUME_BYTES } from "./limit";

const MAX_CHARS = 12_000;
const MAX_PAGES = 20;

/**
 * Pulls plain text out of a resume PDF.
 * Returns null text with a reason when the file can't be read (e.g. a scanned image).
 */
export async function readResume(file: File): Promise<{ text: string | null; problem: string | null }> {
  if (file.size > MAX_RESUME_BYTES) return { text: null, problem: "Resume PDF must be under 4 MB." };

  // Every PDF starts with "%PDF-". The type sent by the browser can be missing or wrong.
  const bytes = new Uint8Array(await file.arrayBuffer());
  if (!new TextDecoder().decode(bytes.subarray(0, 1024)).includes("%PDF-")) {
    return { text: null, problem: "Resume must be a PDF." };
  }

  try {
    const pdf = await getDocumentProxy(bytes);
    if (pdf.numPages > MAX_PAGES) return { text: null, problem: `Resume must be ${MAX_PAGES} pages or fewer.` };
    const { text } = await extractText(pdf, { mergePages: true });
    const clean = text.replace(/\s+/g, " ").trim();
    if (clean.length < 100) {
      return { text: null, problem: "Couldn't read this PDF. Try a text-based one, not a scan." };
    }
    return { text: clean.slice(0, MAX_CHARS), problem: null };
  } catch {
    return { text: null, problem: "Couldn't read this PDF. Try a text-based one, not a scan." };
  }
}
