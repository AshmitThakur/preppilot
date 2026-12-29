import type { Match, Requirement } from "@/lib/match";

type Status = Requirement["status"];
const STATUS_LABEL = { met: "Met", partly: "Partly met", missing: "Missing" };
const STATUSES = Object.keys(STATUS_LABEL) as Status[];

/** Full is met, half is partly met, and empty is missing. The word is always beside it. */
const Bar = ({ status }: { status: Status }) => (
  <span aria-hidden className="bar">
    <span className={`bar-${status}`} />
  </span>
);

/** All the requirements in one row of bars, then each one with the best proof from the resume. */
export function ResumeMatch({ match }: { match: Match }) {
  const { score, requirements, weakest } = match;

  // Briefs saved before requirements existed only have two lists.
  if (!requirements) {
    return (
      <>
        <p className="font-semibold">{score} out of 10</p>
        <div className="grid gap-4 sm:grid-cols-2 print:grid-cols-2">
          <List title="Strengths" items={match.strengths ?? []} />
          <List title="Gaps" items={match.gaps} />
        </div>
      </>
    );
  }

  const groups = STATUSES.map((status) => ({ status, count: requirements.filter((r) => r.status === status).length })).filter(({ count }) => count);
  return (
    <>
      <div className="pb-4 print:pb-0">
        <div className="no-print mb-3 flex gap-1.5">
          {groups.flatMap(({ status, count }) => Array.from({ length: count }, (_, i) => <Bar key={`${status}-${i}`} status={status} />))}
        </div>
        <p>
          <span className="font-semibold">{score} out of 10.</span> Of {requirements.length} main requirements:{" "}
          {groups.map(({ status, count }) => `${count} ${STATUS_LABEL[status].toLowerCase()}`).join(", ")}.
          {weakest ? ` The weakest is ${weakest.requirement}. ${weakest.prepare}` : ""}
        </p>
      </div>
      <ul className="space-y-4 print:space-y-0.5">
        {requirements.map((r, i) => (
          <li key={i} className="border-t border-rule pt-4 sm:flex sm:gap-6 print:block print:break-inside-avoid print:border-0 print:pt-0">
            <span className="flex items-center gap-3 font-mono text-sm sm:block sm:w-28 sm:shrink-0 sm:pt-2 print:inline print:font-sans print:text-[9.5pt] print:font-semibold print:leading-[1.3]">
              <span className="no-print w-20 sm:block sm:w-full"><Bar status={r.status} /></span>
              <span className="sm:mt-1 sm:block print:inline">{STATUS_LABEL[r.status]}<span className="hidden print:inline">: </span></span>
            </span>
            <span className="mt-1 block min-w-0 sm:mt-0 print:inline">
              <span className="font-semibold">{r.requirement}</span>
              {r.proof ? <span className="block print:inline print:before:content-['._']">Best proof: “{r.proof}”</span> : null}
              {r.gap ? <span className="block print:inline print:before:content-['._']">Gap: {r.gap}</span> : null}
            </span>
          </li>
        ))}
      </ul>
    </>
  );
}

function List({ title, items }: { title: string; items: string[] }) {
  return (
    <div>
      <h3 className="font-semibold">{title}</h3>
      <ul className="mt-1 list-disc space-y-1 pl-5">
        {items.map((item, i) => (
          <li key={i}>{item}</li>
        ))}
      </ul>
    </div>
  );
}
