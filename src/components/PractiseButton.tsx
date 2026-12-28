"use client";

import { Icon } from "./icons";
import { usePractice } from "./Practice";

/** Opens the interview room on the first question that isn't ticked yet. */
export function PractiseButton() {
  const { open } = usePractice();
  return (
    <button type="button" onClick={() => open()} className="btn-main flex items-center gap-3 text-left text-lg">
      Practise with an interviewer who argues back
      <Icon name="arrow" />
    </button>
  );
}
