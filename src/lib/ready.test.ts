import { describe, expect, it } from "vitest";
import { parseReady } from "./ready";

describe("parseReady", () => {
  it("reads the ticked questions", () => {
    expect(parseReady("[0,2]", 8)).toEqual([0, 2]);
    expect(parseReady(null, 8)).toEqual([]);
  });

  it("ignores repeats, wrong values and questions that don't exist", () => {
    expect(parseReady('[1,1,8,-1,2.5,"3",null]', 8)).toEqual([1]);
  });

  it("treats broken text as nothing ticked", () => {
    expect(parseReady("{oops", 8)).toEqual([]);
    expect(parseReady('{"0":true}', 8)).toEqual([]);
  });
});
