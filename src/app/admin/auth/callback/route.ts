import { NextResponse, type NextRequest } from "next/server";
import type { EmailOtpType } from "@supabase/supabase-js";
import { createSessionClient } from "@/lib/supabase/server";
import { safeRedirectPath } from "@/lib/urls";

/**
 * Handles links from Supabase emails (invitations, password resets).
 * Supports both the PKCE `code` flow and the `token_hash` flow.
 */
export async function GET(request: NextRequest) {
  const url = request.nextUrl;
  const next = safeRedirectPath(url.searchParams.get("next"), "/admin");
  const db = await createSessionClient();

  const code = url.searchParams.get("code");
  const tokenHash = url.searchParams.get("token_hash");
  const type = url.searchParams.get("type") as EmailOtpType | null;

  let ok = false;
  if (code) ok = !(await db.auth.exchangeCodeForSession(code)).error;
  else if (tokenHash && type) ok = !(await db.auth.verifyOtp({ token_hash: tokenHash, type })).error;

  if (!ok) return NextResponse.redirect(new URL("/admin/login?link_expired=1", request.url));
  // Invited users must choose a password before entering the portal.
  const destination = type === "invite" ? "/admin/reset-password?welcome=1" : next;
  return NextResponse.redirect(new URL(destination, request.url));
}
