import "server-only";
import { createHash } from "node:crypto";
import { headers } from "next/headers";
import { createServiceClient } from "@/lib/supabase/server";

export async function clientIp(): Promise<string> {
  const h = await headers();
  return (h.get("x-forwarded-for")?.split(",")[0] ?? h.get("x-real-ip") ?? "unknown").trim();
}

/** One-way, salted hash so raw IP addresses are never stored. */
export function hashValue(value: string, extra = ""): string {
  const salt = process.env.ANALYTICS_SALT || "forged-lore-default-salt";
  return createHash("sha256").update(`${salt}:${extra}:${value}`).digest("hex").slice(0, 32);
}

/**
 * Database-backed fixed-window rate limit (works across serverless instances).
 * Fails open only when the service role is not configured (local development).
 */
export async function rateLimit(bucket: string, identifier: string, max: number, windowSeconds: number): Promise<boolean> {
  if (!process.env.SUPABASE_SERVICE_ROLE_KEY) return true;
  try {
    const { data, error } = await createServiceClient().rpc("check_rate_limit", {
      p_key: `${bucket}:${hashValue(identifier)}`,
      p_max: max,
      p_window_seconds: windowSeconds,
    });
    if (error) {
      console.error("[rate-limit]", error.message);
      return true;
    }
    return data === true;
  } catch (error) {
    console.error("[rate-limit]", error);
    return true;
  }
}

export function deviceFromUserAgent(ua: string): "mobile" | "tablet" | "desktop" | "bot" | "unknown" {
  if (!ua) return "unknown";
  if (/bot|crawler|spider|crawling|preview|headless|lighthouse|pagespeed/i.test(ua)) return "bot";
  if (/ipad|tablet|(android(?!.*mobile))/i.test(ua)) return "tablet";
  if (/mobi|iphone|android/i.test(ua)) return "mobile";
  return "desktop";
}
