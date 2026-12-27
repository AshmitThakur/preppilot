import { JOBS, type Job } from "./jobs";
import type { ResumeName } from "./resumes";

/** One brief to make. */
export type Case = { id: string; job: Job; resume: ResumeName; run: number };

/** These jobs get all five resumes, and the average resume three times. */
const COMPARED = ["razorpay", "groww", "zerodha", "slice"];
const OTHER_RESUMES: ResumeName[] = ["strong", "weak", "wrongField", "nearlyEmpty"];

export function plan(heldBack: boolean): Case[] {
  const jobs = JOBS.filter((job) => Boolean(job.heldBack) === heldBack);
  const one = (job: Job, resume: ResumeName, run = 1): Case => ({ id: `${job.id}-${resume}-${run}`, job, resume, run });
  const compared = jobs.filter((job) => COMPARED.includes(job.id));
  return [
    ...jobs.map((job) => one(job, "average")),
    ...compared.flatMap((job) => OTHER_RESUMES.map((resume) => one(job, resume))),
    ...compared.flatMap((job) => [2, 3].map((run) => one(job, "average", run))),
  ];
}
