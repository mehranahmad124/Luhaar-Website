import { NextResponse } from "next/server";
import { isSupabaseConfigured } from "@/lib/env";
import { createServiceClient } from "@/lib/supabase/server";
import { intakeInquiry } from "@/lib/server/inquiries";
import { clientIp, rateLimit } from "@/lib/server/request";
import { flattenZodErrors } from "@/lib/validation/admin";
import { inquirySchema, validateAttachment } from "@/lib/validation/inquiry";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const MIN_FILL_MS = 3000;

function json(status: number, body: Record<string, unknown>) {
  return NextResponse.json(body, { status, headers: { "Cache-Control": "no-store" } });
}

export async function POST(request: Request) {
  // CSRF: only accept same-origin browser submissions.
  const origin = request.headers.get("origin");
  if (origin && new URL(origin).host !== request.headers.get("host")) return json(403, { error: "Cross-site submissions are not allowed." });

  if (!isSupabaseConfigured() || !process.env.SUPABASE_SERVICE_ROLE_KEY) {
    return json(503, { error: "Inquiries cannot be received yet because the website database is not connected. Please email us directly." });
  }

  const ip = await clientIp();
  if (!(await rateLimit("inquiry", ip, 5, 600))) {
    return json(429, { error: "Too many inquiries were sent from your connection. Please wait a few minutes and try again." });
  }

  let form: FormData;
  try {
    form = await request.formData();
  } catch {
    return json(400, { error: "The form could not be read. Please try again." });
  }

  const raw = Object.fromEntries([...form.entries()].filter(([, v]) => typeof v === "string")) as Record<string, string>;
  const parsed = inquirySchema.safeParse({ ...raw, privacyConsent: raw.privacyConsent === "true" || raw.privacyConsent === "on" });
  if (!parsed.success) {
    return json(422, { error: "Please correct the highlighted fields.", fieldErrors: flattenZodErrors(parsed.error) });
  }
  const data = parsed.data;

  // Spam checks: honeypot filled, or the form was completed implausibly fast.
  if (data.website || (data.startedAt && Date.now() - data.startedAt < MIN_FILL_MS)) {
    return json(400, { error: "Your inquiry could not be processed. Please try again." });
  }

  let attachment: { file: File; bytes: Buffer } | null = null;
  const file = form.get("attachment");
  if (file instanceof File && file.size > 0) {
    const bytes = Buffer.from(await file.arrayBuffer());
    const problem = validateAttachment(file, bytes.subarray(0, 16));
    if (problem) return json(422, { error: problem, fieldErrors: { attachment: problem } });
    attachment = { file, bytes };
  }

  try {
    const result = await intakeInquiry(createServiceClient(), data, attachment, typeof raw.sourcePath === "string" ? raw.sourcePath : null);
    return json(result.duplicate ? 200 : 201, {
      reference: result.reference,
      emailNote: result.duplicate ? "We had already received this message — there is no need to send it again." : "We will reply to the email address you provided.",
    });
  } catch (error) {
    console.error("[inquiry]", error);
    return json(500, { error: "We could not save your inquiry. Please try again, or email us directly." });
  }
}
