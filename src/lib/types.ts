import type { Plan } from "./interview";
import type { Dossier } from "./schema";
import type { Source } from "./research";
import type { RunInfo } from "./generate";

/** What /api/dossier returns, and what a saved dossier page renders. */
export type DossierResult = {
  id: string | null;
  company: string;
  site?: string | null; // the company's own website, only when we're sure (see logo.ts)
  jobTitle?: string | null; // found in the job description, not saved separately
  dossier: Dossier;
  sources: Source[];
  run?: Pick<RunInfo, "model" | "latencyMs">;
  notes: string[];
  createdAt?: string;
  plan?: Plan | null; // interview date, status, ticks and new stories
};
