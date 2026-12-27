import type { Dossier } from "./schema";
import type { Source } from "./research";
import type { RunInfo } from "./generate";

/** What /api/dossier returns, and what a saved dossier page renders. */
export type DossierResult = {
  id: string | null;
  company: string;
  jobTitle?: string | null; // found in the job description, not saved separately
  dossier: Dossier;
  sources: Source[];
  run?: Pick<RunInfo, "model" | "latencyMs">;
  notes: string[];
  createdAt?: string;
};
