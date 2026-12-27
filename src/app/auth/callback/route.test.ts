import { beforeEach, expect, it, vi } from "vitest";

const exchangeCodeForSession = vi.fn();
vi.mock("@/lib/supabase/server", () => ({ createClient: async () => ({ auth: { exchangeCodeForSession } }) }));

import { GET } from "./route";

const land = async (query: string) =>
  (await GET(new Request(`https://preppilot.example/auth/callback${query}`))).headers.get("location");

beforeEach(() => exchangeCodeForSession.mockReset().mockResolvedValue({ error: null }));

it("swaps the code for a session and goes home", async () => {
  expect(await land("?code=abc")).toBe("https://preppilot.example/");
  expect(exchangeCodeForSession).toHaveBeenCalledWith("abc");
});

it("goes back to the login page when they press Cancel at Google", async () => {
  expect(await land("?error=access_denied")).toBe("https://preppilot.example/login?error=link");
  expect(exchangeCodeForSession).not.toHaveBeenCalled();
});

it("goes back to the login page when the code is no good", async () => {
  exchangeCodeForSession.mockResolvedValue({ error: new Error("expired") });
  expect(await land("?code=old")).toBe("https://preppilot.example/login?error=link");
});

it("never sends anyone to another site", async () => {
  expect(await land("?code=abc&next=https://evil.example")).toBe("https://preppilot.example/");
});
