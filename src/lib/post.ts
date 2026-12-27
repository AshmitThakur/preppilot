/** Sends a request to our own API. Every failure becomes a plain sentence the person can act on. */
export async function post<T>(url: string, init: RequestInit): Promise<T> {
  let res: Response;
  try {
    res = await fetch(url, { ...init, method: "POST" });
  } catch {
    throw new Error("Couldn't reach PrepPilot. Check your internet connection and try again.");
  }

  // The hosting service answers with plain text, not JSON, when it stops a request itself.
  const data = await res.json().catch(() => null);
  if (res.ok && data) return data as T;
  if (typeof data?.error === "string") throw new Error(data.error);
  if (res.status === 413) throw new Error("Your resume is too big. Use a PDF under 4 MB.");
  if (res.status === 504) throw new Error("This took too long. Try again in a minute.");
  throw new Error("Something went wrong on our side. Try again in a minute.");
}
