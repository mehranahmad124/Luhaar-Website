import { NextResponse, type NextRequest } from "next/server";
import { createServerClient } from "@supabase/ssr";

/**
 * Runs only for /admin. Refreshes the Supabase session cookie and sends
 * unauthenticated visitors to the login page. Authorisation (roles/permissions)
 * is enforced again on the server for every page and action.
 */
const PUBLIC_ADMIN_PATHS = ["/admin/login", "/admin/forgot-password", "/admin/reset-password", "/admin/auth/callback", "/admin/setup-required"];

export async function middleware(request: NextRequest) {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  const { pathname } = request.nextUrl;
  const isPublicAdminPath = PUBLIC_ADMIN_PATHS.some((p) => pathname === p || pathname.startsWith(`${p}/`));

  if (!url || !key) {
    if (pathname === "/admin/setup-required") return NextResponse.next();
    return NextResponse.redirect(new URL("/admin/setup-required", request.url));
  }

  let response = NextResponse.next({ request });
  const supabase = createServerClient(url, key, {
    cookies: {
      getAll: () => request.cookies.getAll(),
      setAll: (toSet) => {
        for (const { name, value } of toSet) request.cookies.set(name, value);
        response = NextResponse.next({ request });
        for (const { name, value, options } of toSet) response.cookies.set(name, value, options);
      },
    },
  });

  // Supabase can occasionally be slow. Rather than hang until the platform gives up with a 504,
  // stop waiting after a few seconds and let the request through: every admin page and action
  // checks the signed-in user again on the server before showing or changing anything.
  const result = await Promise.race([
    supabase.auth.getUser().then(({ data }) => ({ user: data.user })),
    new Promise<"timeout">((resolve) => setTimeout(() => resolve("timeout"), 8000)),
  ]).catch(() => ({ user: null }));
  if (result === "timeout") return response;
  if (!result.user && !isPublicAdminPath) {
    const login = new URL("/admin/login", request.url);
    if (pathname !== "/admin") login.searchParams.set("next", pathname);
    return NextResponse.redirect(login);
  }
  return response;
}

export const config = {
  matcher: ["/admin/:path*"],
};
