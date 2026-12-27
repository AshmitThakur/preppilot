import { Document, Font, Link, Page, StyleSheet, Text, View, type DocumentProps } from "@react-pdf/renderer";
import { companyLines } from "./company";
import { formatDate } from "./date";
import { SHORT_NOTE, SHORT_NOTE_NO_MATCH } from "./describe";
import type { DossierResult } from "./types";

/*
 * The brief as a real PDF file. This file and the PDF library are big, so they are only loaded
 * when somebody clicks "Download PDF".
 */

/** Source Sans has the English letters, and Hind has Hindi and ₹. The PDF tries them in this order. */
const BODY = ["Sans", "Sans Ext", "Hindi"];
const HEADING = ["Headline", "Sans Ext", "Hindi"];

export function registerFonts(folder = "/fonts") {
  const weights = (name: string) => [400, 600].map((w) => ({ src: `${folder}/${name}-${w}.woff`, fontWeight: w }));
  Font.register({ family: "Sans", fonts: weights("source-sans") });
  Font.register({ family: "Sans Ext", fonts: weights("source-sans-ext") });
  Font.register({ family: "Hindi", fonts: weights("hind-hindi") });
  Font.register({ family: "Headline", src: `${folder}/hind-700.woff`, fontWeight: 600 });
  Font.registerHyphenationCallback((word) => [word]); // don't split words over two lines
}

/** Characters AI models like to use that the fonts don't have, and what to print instead. */
const SWAPS: [RegExp, string][] = [
  [/[\u2010\u2011]/g, "-"],
  [/[\u2012\u2015]/g, "–"],
  [/[\u2000-\u200a\u202f\u2028\u2029]/g, " "],
  [/[\u2190\u2192]/g, "-"],
  [/\u2265/g, ">="],
  [/\u2264/g, "<="],
  [/[\p{Extended_Pictographic}\u200b\u2060\ufe0f\ufeff]/gu, ""], // emoji and invisible characters
];
const PRINTABLE =
  /^[\s\x20-\x7e\u00a0-\u017f\u0901-\u0903\u0905-\u090d\u090f-\u0911\u0913-\u0928\u092a-\u0933\u0935-\u0939\u093c-\u0945\u0947-\u0949\u094b-\u094d\u0950\u0958-\u095e\u0960-\u0970\u200c\u200d\u2013\u2014\u2018-\u201a\u201c-\u201e\u2022\u2026\u2032\u2033\u20ac\u20b9\u2122]*$/;

export function cleanText(text: string) {
  // ©, ® and ™ count as emoji, but the fonts have them.
  return SWAPS.reduce((t, [from, to]) => t.replace(from, (c) => (/[©®™]/.test(c) ? c : to)), text.normalize("NFC"));
}

/** The same brief with every piece of text cleaned. */
function clean(result: DossierResult): DossierResult {
  return JSON.parse(JSON.stringify(result), (_key, value) => (typeof value === "string" ? cleanText(value) : value));
}

/** False when the brief has letters the PDF fonts can't show, such as Tamil. The browser's own print can. */
export function canMakePdf(result: DossierResult): boolean {
  const { company, dossier, sources } = clean(result);
  return PRINTABLE.test([company, JSON.stringify(dossier), ...sources.map((s) => s.title)].join(" "));
}

/** "PrepPilot-Razorpay.pdf" */
export function pdfName(company: string) {
  const name = company.replace(/[^\p{L}\p{M}\p{N}]+/gu, "-").replace(/^-+|-+$/g, "").slice(0, 60);
  return `PrepPilot-${name || "brief"}.pdf`;
}

type Layout = { size: number; sources: "all" | "cited" | "none" };

/** Tried in order until everything is on one A4 page. The sources go first, and the text never gets below 9pt. */
const LAYOUTS: Layout[] = [
  { size: 9.5, sources: "all" },
  { size: 9.5, sources: "cited" }, // only the ones the company facts and the news point to
  { size: 9.5, sources: "none" },
  { size: 9, sources: "none" },
];

/** Makes the PDF with the first layout that fits. A very long brief keeps the last one and gets a second page. */
export async function makePdf<T>(
  result: DossierResult,
  render: (doc: React.ReactElement<DocumentProps>) => Promise<T>,
): Promise<T> {
  const cleaned = clean(result);
  let file: T | undefined;
  for (const layout of LAYOUTS) {
    let pages = 1;
    file = await render(briefDocument(cleaned, layout, (n) => (pages = n)));
    if (pages === 1) break;
  }
  return file as T;
}

const STATUS = { met: "Met", partly: "Partly met", missing: "Missing" };

const styles = StyleSheet.create({
  page: {
    paddingVertical: 32,
    paddingHorizontal: 34,
    fontFamily: BODY,
    color: "#141618",
    fontFeatureSettings: { liga: 0 }, // joined letters like "ffi" get lost when text is copied
  },
  top: { flexDirection: "row", justifyContent: "space-between", alignItems: "flex-end", gap: 12, paddingBottom: 6 },
  company: { flexShrink: 1, fontFamily: HEADING, fontWeight: 600, fontSize: 18, lineHeight: 1.2 },
  date: { flexShrink: 0, color: "#4c5357" },
  section: { borderTopWidth: 0.75, borderTopColor: "#b5baba", paddingTop: 5, paddingBottom: 5 },
  heading: { fontFamily: HEADING, fontWeight: 600, fontSize: 11, lineHeight: 1.3, marginBottom: 1 },
  bold: { fontWeight: 600 },
  row: { flexDirection: "row" },
  rowText: { flex: 1 },
  link: { color: "#141618", textDecoration: "none" },
});

function briefDocument(result: DossierResult, layout: Layout, onPages: (pages: number) => void) {
  const { company, dossier, createdAt } = result;
  const { match, eligibility } = dossier;
  const text = { fontSize: layout.size, lineHeight: 1.3 };
  const small = { fontSize: 9, lineHeight: 1.2 };
  const facts = companyLines(dossier.company);
  const cited = new Set([...facts, ...dossier.news].map((item) => item.source));
  const sources = result.sources.filter((s) => layout.sources === "all" || (layout.sources === "cited" && cited.has(s.n)));
  const dates = new Map(result.sources.flatMap((s) => (s.date ? [[s.n, formatDate(new Date(s.date), "short")]] : [])));
  const listed = new Set(sources.map((s) => s.n));
  /** The date and number of a source, when there is room to list it. */
  const cite = (n?: number) => (n && dates.has(n) ? ` (${dates.get(n)})` : "") + (n && listed.has(n) ? ` [${n}]` : "");

  return (
    <Document title={`${company}: interview brief`} creator="PrepPilot" producer="PrepPilot">
      <Page size="A4" style={styles.page}>
        <View style={styles.top}>
          <Text style={styles.company}>{company}</Text>
          <Text style={[styles.date, text]}>Interview brief, {formatDate(createdAt ? new Date(createdAt) : new Date(), "long")}</Text>
        </View>

        {dossier.short ? <Text style={[styles.bold, text, { paddingBottom: 5 }]}>{match ? SHORT_NOTE : SHORT_NOTE_NO_MATCH}</Text> : null}

        <Section title="Likely questions">
          {dossier.questions.map((question, i) => (
            <Row key={i} mark={`${i + 1}.`} width={16} style={text}>{question}</Row>
          ))}
        </Section>

        <Section title="The role">
          <Text style={text}>{dossier.role}</Text>
        </Section>

        {match || eligibility?.length ? (
          <Section title="Resume match">
            {match ? (
              <Text style={text}>
                <Text style={styles.bold}>{match.score} out of 10.</Text>
                {match.weakest ? ` The weakest is ${match.weakest.requirement}. ${match.weakest.prepare}` : ""}
              </Text>
            ) : null}
            {match?.requirements?.map((r, i) => (
              <Text key={i} style={text}>
                <Text style={styles.bold}>
                  {STATUS[r.status]}: {r.requirement}.
                </Text>
                {r.proof ? ` Best proof: “${r.proof}”.` : ""}
                {r.gap ? ` Gap: ${r.gap}` : ""}
              </Text>
            ))}
            {match?.strengths ? <Named name="Strengths" style={text}>{match.strengths.join("; ")}</Named> : null}
            {match?.strengths ? <Named name="Gaps" style={text}>{match.gaps.join("; ")}</Named> : null}
            {eligibility?.length ? <Named name="Eligibility, not scored" style={text}>{eligibility.join("; ")}</Named> : null}
          </Section>
        ) : null}

        {facts.length ? (
          <Section title="The company">
            {facts.map((fact) => (
              <Named key={fact.label} name={fact.label} style={text}>{fact.text + cite(fact.source)}</Named>
            ))}
          </Section>
        ) : null}

        {dossier.news.length ? (
          <Section title="Recent news">
            {dossier.news.map((item, i) => (
              <Row key={i} mark="•" width={10} style={text}>
                {item.headline + cite(item.source)}
              </Row>
            ))}
          </Section>
        ) : null}

        <Section title="Questions to ask them">
          {dossier.askThem.map((question, i) => (
            <Row key={i} mark="•" width={10} style={text}>{question}</Row>
          ))}
        </Section>

        {sources.length ? (
          <Section title="Sources">
            {sources.map((s) => (
              <Row key={s.n} mark={`[${s.n}]`} width={18} style={small}>
                <Link src={s.url} style={styles.link}>{s.title}</Link>
              </Row>
            ))}
          </Section>
        ) : null}

        {/* Prints nothing. It only tells makePdf how many pages there are. */}
        <Text
          fixed
          style={{ position: "absolute", fontSize: 1 }}
          render={({ totalPages }) => {
            if (totalPages) onPages(totalPages);
            return "";
          }}
        />
      </Page>
    </Document>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <View style={styles.section}>
      <Text style={styles.heading} minPresenceAhead={20}>{title}</Text>
      {children}
    </View>
  );
}

type TextStyle = { fontSize: number; lineHeight: number };

/** A number or bullet, with the text beside it. Long text wraps under itself. */
function Row({ mark, width, style, children }: { mark: string; width: number; style: TextStyle; children: React.ReactNode }) {
  return (
    <View style={styles.row} wrap={false}>
      <Text style={[style, { width }]}>{mark}</Text>
      <Text style={[style, styles.rowText]}>{children}</Text>
    </View>
  );
}

function Named({ name, style, children }: { name: string; style: TextStyle; children: string }) {
  return (
    <Text style={style}>
      <Text style={styles.bold}>{name}: </Text>
      {children}
    </Text>
  );
}
