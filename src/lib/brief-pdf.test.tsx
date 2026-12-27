import { renderToBuffer } from "@react-pdf/renderer";
import { extractText, getDocumentProxy } from "unpdf";
import { beforeAll, describe, expect, it } from "vitest";
import { canMakePdf, cleanText, makePdf, pdfName, registerFonts } from "./brief-pdf";
import { sampleResult } from "./sample";
import type { DossierResult } from "./types";

beforeAll(() => registerFonts("public/fonts"));

/** Makes the PDF, then reads the text back out of it, the way copying from it would. */
async function read(result: DossierResult) {
  const file = await makePdf(result, renderToBuffer);
  const { text, totalPages } = await extractText(await getDocumentProxy(new Uint8Array(file)), { mergePages: true });
  return { text: text.replace(/\s+/g, " "), pages: totalPages };
}

const withDossier = (change: Partial<DossierResult["dossier"]>): DossierResult => ({
  ...sampleResult,
  dossier: { ...sampleResult.dossier, ...change },
});

const manySources = Array.from({ length: 40 }, (_, i) => ({ ...sampleResult.sources[0], n: i + 1 }));

describe("the PDF", () => {
  it("is one page with real text, and has every section", async () => {
    const { text, pages } = await read(sampleResult);
    expect(pages).toBe(1);
    for (const part of ["Acme Pay", "Likely questions", "The role", "7 out of 10", "Eligibility, not scored", "Recent news", "Sources"]) {
      expect(text).toContain(part);
    }
  });

  it("says so when the brief is based on a short description", async () => {
    expect((await read(withDossier({ short: true }))).text).toContain("only a rough guide");
    expect((await read(sampleResult)).text).not.toContain("rough guide");
  });

  it("keeps every letter when text is copied out", async () => {
    expect((await read(sampleResult)).text).toContain("engineering office in Pune");
  });

  it("shows ₹ and Hindi", async () => {
    const { text } = await read(withDossier({ role: "The stipend is ₹40,000 a month. आप टीम के साथ काम करेंगे।" }));
    expect(text).toContain("₹40,000");
    expect(text).toContain("आप टीम के साथ काम");
  });

  it("drops the sources first when there isn't room for everything", async () => {
    const { text, pages } = await read({ ...sampleResult, sources: manySources });
    expect(pages).toBe(1);
    expect(text).toContain("[2] About Acme Pay [3] About Acme Pay"); // the two the news cites
    expect(text).toContain("a loss of ₹18 crore. [4]");
    expect(text).not.toContain("[5]");

    const tight = await read({ ...withDossier({ role: "You would build features for shop owners. ".repeat(65) }), sources: manySources });
    expect(tight.pages).toBe(1);
    expect(tight.text).not.toMatch(/\[\d\]/); // no number pointing at a source that isn't there
    expect(tight.text).toContain("What do shop owners complain about");
  });

  it("uses a second page rather than tiny text", async () => {
    expect((await read(withDossier({ role: "You would build features for shop owners. ".repeat(150) }))).pages).toBe(2);
  });
});

describe("cleanText", () => {
  it("swaps characters the fonts don't have", () => {
    expect(cleanText("a real\u2011time app → 5\u202f000 users ≥ 3 🙂 ₹5 Acme™")).toBe("a real-time app - 5 000 users >= 3  ₹5 Acme™");
  });
});

describe("canMakePdf", () => {
  it("says no to letters the fonts don't have, so the browser can print them", () => {
    expect(canMakePdf(sampleResult)).toBe(true);
    expect(canMakePdf(withDossier({ role: "हिन्दी और English, ₹5, “quotes” – café" }))).toBe(true);
    expect(canMakePdf(withDossier({ role: "தமிழ்" }))).toBe(false);
  });
});

describe("pdfName", () => {
  it.each([
    ["Razorpay", "PrepPilot-Razorpay.pdf"],
    ["Tata Consultancy Services (TCS)", "PrepPilot-Tata-Consultancy-Services-TCS.pdf"],
    ["../../etc", "PrepPilot-etc.pdf"],
    ["ज़ोमैटो", "PrepPilot-ज़ोमैटो.pdf"],
    ["!!!", "PrepPilot-brief.pdf"],
  ])("names the file after %s", (company, name) => expect(pdfName(company)).toBe(name));
});
