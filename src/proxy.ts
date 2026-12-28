import { createServerClient, type CookieOptions } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";

/**
 * Runs before every page request (Next.js 16 calls this "proxy", it used to be "middleware").
 * 1. Refreshes the Supabase session cookie so it doesn't expire mid-visit.
 * 2. Sends signed-out visitors to /login, except on the public pages (an optimistic check: pages and the API
 *    still verify the user themselves, and the database enforces row-level security).
 */
export async function proxy(request: NextRequest) {
  // What Supabase wants added to the reply after it renews a session.
  const newCookies: { name: string; value: string; options: CookieOptions }[] = [];
  const newHeaders: Record<string, string> = {};

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(cookiesToSet, headers) {
          cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value));
          newCookies.push(...cookiesToSet);
          Object.assign(newHeaders, headers);
        },
      },
    },
  );

  const {
    data: { user },
  } = await supabase.auth.getUser();

  /** Adds the renewed session, plus the "never cache this" headers that keep it private. */
  function withSession(response: NextResponse) {
    newCookies.forEach(({ name, value, options }) => response.cookies.set(name, value, options));
    Object.entries(newHeaders).forEach(([key, value]) => response.headers.set(key, value));
    return response;
  }

  const path = request.nextUrl.pathname;
  const isPublic = path === "/" || path === "/sample" || path === "/privacy" || path.startsWith("/login") || path.startsWith("/auth");

  if (!user && !isPublic && !path.startsWith("/api")) {
    const url = request.nextUrl.clone();
    url.pathname = "/login";
    return withSession(NextResponse.redirect(url));
  }

  return withSession(NextResponse.next({ request }));
}

export const config = {
  // Skip static files, images and fonts.
  matcher: ["/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp|woff)$).*)"],
};
