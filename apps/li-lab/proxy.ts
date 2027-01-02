import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";

const protectedPaths = ["/analysis", "/updates", "/methods/drafts", "/methods/new", "/workspace"];

function isProtected(pathname: string) {
  return protectedPaths.some((path) => pathname === path || pathname.startsWith(`${path}/`));
}

export async function proxy(request: NextRequest) {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ?? process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  const protectedRequest = isProtected(request.nextUrl.pathname);

  if (!url || !key) {
    if (!protectedRequest || process.env.NODE_ENV !== "production") return NextResponse.next();
    const login = new URL("/login", request.url);
    login.searchParams.set("error", "setup");
    login.searchParams.set("next", `${request.nextUrl.pathname}${request.nextUrl.search}`);
    return NextResponse.redirect(login);
  }

  let response = NextResponse.next({ request });
  const client = createServerClient(url, key, {
    cookies: {
      getAll: () => request.cookies.getAll(),
      setAll: (items) => {
        items.forEach(({ name, value }) => request.cookies.set(name, value));
        response = NextResponse.next({ request });
        items.forEach(({ name, value, options }) => response.cookies.set(name, value, options));
      }
    }
  });
  // Refresh cookies and redirect obvious guests only. The session itself is
  // untrusted: every protected page still checks currentUser() on the server.
  const { data: { session } } = await client.auth.getSession();

  if (protectedRequest && !session?.access_token) {
    const login = new URL("/login", request.url);
    login.searchParams.set("next", `${request.nextUrl.pathname}${request.nextUrl.search}`);
    const redirectResponse = NextResponse.redirect(login);
    response.cookies.getAll().forEach((cookie) => redirectResponse.cookies.set(cookie));
    return redirectResponse;
  }

  return response;
}

export const config = {
  matcher: ["/analysis/:path*", "/updates/:path*", "/methods/drafts/:path*", "/methods/new/:path*", "/workspace/:path*", "/login"]
};
