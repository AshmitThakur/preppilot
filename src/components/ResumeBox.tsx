"use client";

import { useRef, useState } from "react";
import { MAX_RESUME_BYTES } from "@/lib/limit";

function readableSize(bytes: number) {
  return bytes < 1024 * 1024 ? `${Math.ceil(bytes / 1024)} KB` : `${(bytes / 1024 / 1024).toFixed(1)} MB`;
}

/** Pick a resume by dropping it, clicking, or with the keyboard. A real file input sits inside the label. */
export function ResumeBox({ file, onChange }: { file: File | null; onChange: (file: File | null) => void }) {
  const input = useRef<HTMLInputElement>(null);
  const [dragging, setDragging] = useState(false);
  const [problem, setProblem] = useState("");

  function choose(next: File | undefined) {
    if (!next) return;
    if (next.type !== "application/pdf" && !next.name.toLowerCase().endsWith(".pdf")) {
      setProblem("That isn't a PDF. Save your resume as a PDF and try again.");
    } else if (!next.size) {
      setProblem("That file is empty. Save your resume as a PDF again, or choose a different one.");
    } else if (next.size > MAX_RESUME_BYTES) {
      setProblem("That file is too big. Use a PDF under 4 MB.");
    } else {
      setProblem("");
      onChange(next);
    }
  }

  return (
    <div>
      <label
        onDragOver={(e) => {
          e.preventDefault(); // without this the browser opens the file instead
          setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragging(false);
          choose(e.dataTransfer.files[0]);
        }}
        className={`relative flex min-h-28 cursor-pointer flex-col items-center justify-center rounded-lg border-2 px-4 py-5 text-center outline-offset-2 outline-ink hover:border-ink has-focus-visible:outline-3 ${
          file ? "border-solid" : "border-dashed"
        } ${dragging ? "border-ink bg-rule" : "border-field bg-sheet"}`}
      >
        <input
          ref={input}
          type="file"
          accept="application/pdf,.pdf"
          aria-describedby="resume-problem"
          onChange={(e) => {
            choose(e.target.files?.[0]);
            e.target.value = ""; // so the same file can be picked again after removing it
          }}
          className="sr-only"
        />
        {file ? (
          <>
            <span className="wrap-anywhere text-lg font-semibold">{file.name}</span>
            <span className="text-muted">{readableSize(file.size)}. Choose a different one</span>
          </>
        ) : (
          <>
            <span className="text-lg font-semibold">
              Choose your resume<span className="pointer-coarse:hidden"> or drop it here</span>
            </span>
            <span className="text-muted">PDF, up to 4 MB</span>
          </>
        )}
      </label>

      {file ? (
        <button
          type="button"
          onClick={() => {
            onChange(null);
            setProblem("");
            input.current?.focus();
          }}
          className="btn-plain mt-2 text-sm"
        >
          Remove
        </button>
      ) : null}
      <p id="resume-problem" role="alert" className={problem ? "problem mt-3" : ""}>{problem}</p>
    </div>
  );
}
