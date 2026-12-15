import { getSettings } from "@/lib/data/public";
import { absoluteUrl } from "@/lib/env";

export const revalidate = 86400;

/** RFC 9116 security.txt: where to report a security problem with the site. */
export async function GET() {
  const { business } = await getSettings();
  if (!business.email) return new Response("Not found", { status: 404 });
  // Must be under a year ahead; regenerated daily, so it never lapses.
  const expires = new Date(Date.now() + 180 * 24 * 60 * 60 * 1000).toISOString();
  const body = [
    `Contact: mailto:${business.email}`,
    `Expires: ${expires}`,
    "Preferred-Languages: en",
    `Canonical: ${absoluteUrl("/.well-known/security.txt")}`,
    "",
  ].join("\n");
  return new Response(body, { headers: { "Content-Type": "text/plain; charset=utf-8" } });
}
