import type { Match } from "@/lib/match";

const STATUS_LABEL = { met: "Met", partly: "Partly met", missing: "Missing" };

/** The score, then each main requirement of the job with the best proof from the resume. */
export function ResumeMatch({ match }: { match: Match }) {
  const { score, requirements } = match;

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

  const met = requirements.filter((r) => r.status === "met").length;
  const partly = requirements.filter((r) => r.status === "partly").length;
  return (
    <>
      <p>
        <span className="font-semibold">{score} out of 10.</span> Your resume meets {met} of the {requirements.length} main
        requirements{partly ? ` and partly meets ${partly}` : ""}.
      </p>
      <ul className="space-y-3 print:space-y-0.5">
        {requirements.map((r, i) => (
          <li key={i} className="print:break-inside-avoid">
            <span className="font-semibold">
              {STATUS_LABEL[r.status]}: {r.requirement}
            </span>
            {r.proof ? <span className="block print:inline print:before:content-['._']">Your best proof: “{r.proof}”</span> : null}
            {r.gap ? <span className="block print:inline print:before:content-['._']">Gap: {r.gap}</span> : null}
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
