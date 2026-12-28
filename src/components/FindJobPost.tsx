"use client";

import { useState } from "react";
import type { JobPost } from "@/lib/job-posts";
import { post } from "@/lib/post";

type Props = { company: string; role: string; onPick: (post: JobPost) => void };

/** Looks for the real job post when we know little about the job. Its text is only used if they pick it. */
export function FindJobPost({ company, role, onPick }: Props) {
  const [posts, setPosts] = useState<JobPost[] | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function find() {
    setError("");
    setPosts(null);
    setLoading(true);
    try {
      const found = await post<{ posts: JobPost[] }>("/api/job-post", {
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ company, role }),
      });
      setPosts(found.posts);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="mt-6 space-y-4">
      <div className="flex flex-wrap items-center gap-x-5 gap-y-3">
        <p>
          <span className="font-semibold">That&apos;s not much to go on.</span> The real job post would make a better brief.
        </p>
        <button type="button" onClick={find} disabled={loading || !company.trim() || !role.trim()} className="btn-plain">
          {loading ? "Looking..." : "Find the job post"}
        </button>
      </div>
      <div role="status">
        {posts?.length ? (
          <>
            <p className="font-semibold">Is it one of these?</p>
            <ul className="mt-2 divide-y divide-rule rounded-lg border border-rule bg-sheet">
              {posts.map((p) => (
                <li key={p.url} className="wrap-anywhere space-y-2 p-4">
                  <a href={p.url} target="_blank" rel="noreferrer" className="text-link">{p.title}</a>
                  <p className="text-sm text-muted">
                    {p.site}. {p.date ? `The page says: ${/ago$/i.test(p.date) ? "" : "posted "}${p.date}` : "The page doesn't give a date"}
                  </p>
                  <button type="button" onClick={() => onPick(p)} className="btn-plain text-sm">Use this one</button>
                </li>
              ))}
            </ul>
          </>
        ) : null}
        {posts && !posts.length ? (
          <p>We couldn&apos;t find an open job like that. You can carry on with what you told us.</p>
        ) : null}
      </div>
      {error ? <p role="alert" className="problem">{error}</p> : null}
    </div>
  );
}
