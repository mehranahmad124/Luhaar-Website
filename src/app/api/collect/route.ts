import { NextResponse } from "next/server";
import { headers } from "next/headers";
import { isSupabaseConfigured } from "@/lib/env";
import { createServiceClient } from "@/lib/supabase/server";
import { clientIp, deviceFromUserAgent, hashValue, rateLimit } from "@/lib/server/request";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * Cookieless first-party page-view collection.
 * Stored: path, referring host, country (from the hosting provider's geo header), device class
 * and a daily-rotating salted hash used only to count unique visitors. No IPs, no cookies.
 */
export async function POST(request: Request) {
  if (!isSupabaseConfigured() || !process.env.SUPABASE_SERVICE_ROLE_KEY) return new NextResponse(null, { status: 204 });

  const h = await headers();
  if (h.get("dnt") === "1" || h.get("sec-gpc") === "1") return new NextResponse(null, { status: 204 });

  let body: { path?: unknown; referrer?: unknown };
  try {
    body = await request.json();
  } catch {
    return new NextResponse(null, { status: 400 });
  }
  const path = typeof body.path === "string" ? body.path.slice(0, 200) : null;
  if (!path || !path.startsWith("/") || path.startsWith("/admin")) return new NextResponse(null, { status: 204 });

  const ua = h.get("user-agent") ?? "";
  const device = deviceFromUserAgent(ua);
  if (device === "bot") return new NextResponse(null, { status: 204 });

  const ip = await clientIp();
  if (!(await rateLimit("collect", ip, 120, 60))) return new NextResponse(null, { status: 204 });

  let referrerHost: string | null = null;
  if (typeof body.referrer === "string" && body.referrer) {
    try {
      const host = new URL(body.referrer).hostname.replace(/^www\./, "");
      if (host && host !== h.get("host")?.split(":")[0]) referrerHost = host.slice(0, 100);
    } catch {
      /* ignore malformed referrers */
    }
  }

  const day = new Date().toISOString().slice(0, 10);
  const db = createServiceClient();
  let productId: string | null = null;
  let categoryId: string | null = null;
  const productMatch = path.match(/^\/products\/([a-z0-9-]+)$/);
  const categoryMatch = path.match(/^\/collections\/([a-z0-9-]+)$/);
  if (productMatch) {
    const { data } = await db.from("products").select("id, primary_category_id").eq("slug", productMatch[1]).maybeSingle();
    productId = (data?.id as string) ?? null;
    categoryId = (data?.primary_category_id as string) ?? null;
  } else if (categoryMatch) {
    const { data } = await db.from("categories").select("id").eq("slug", categoryMatch[1]).maybeSingle();
    categoryId = (data?.id as string) ?? null;
  }

  await db.from("analytics_events").insert({
    event_type: "pageview",
    path,
    referrer_host: referrerHost,
    country: (h.get("x-vercel-ip-country") ?? h.get("cf-ipcountry") ?? null)?.slice(0, 2) ?? null,
    device,
    visitor_hash: hashValue(`${ip}|${ua}`, day),
    product_id: productId,
    category_id: categoryId,
  });
  return new NextResponse(null, { status: 204 });
}
