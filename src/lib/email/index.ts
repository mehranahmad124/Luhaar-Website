import "server-only";
import { escapeHtml } from "@/lib/markdown";

export type EmailResult =
  | { status: "sent"; id: string | null }
  | { status: "failed"; error: string }
  | { status: "not_configured"; error: string };

interface EmailMessage {
  to: string;
  subject: string;
  text: string;
  replyTo?: string;
}

/**
 * Provider-agnostic email sender. Supported: "resend" (HTTP API, no SDK needed) and
 * "log" (development: writes to the server log and reports `not_configured` —
 * it is never reported as delivered).
 */
export async function sendEmail(message: EmailMessage): Promise<EmailResult> {
  const provider = process.env.EMAIL_PROVIDER ?? "log";
  const from = process.env.EMAIL_FROM;

  if (provider === "resend") {
    const key = process.env.RESEND_API_KEY;
    if (!key || !from) return { status: "not_configured", error: "RESEND_API_KEY or EMAIL_FROM is missing" };
    try {
      const res = await fetch("https://api.resend.com/emails", {
        method: "POST",
        headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
        body: JSON.stringify({
          from,
          to: [message.to],
          subject: message.subject,
          text: message.text,
          html: textToHtml(message.text),
          reply_to: message.replyTo,
        }),
        signal: AbortSignal.timeout(10_000),
      });
      const body = (await res.json().catch(() => ({}))) as { id?: string; message?: string };
      if (!res.ok) return { status: "failed", error: body.message ?? `Email provider returned ${res.status}` };
      return { status: "sent", id: body.id ?? null };
    } catch (error) {
      return { status: "failed", error: error instanceof Error ? error.message : "Email request failed" };
    }
  }

  // Development aid only: message bodies (which contain customer details) are never written
  // to production logs.
  if (process.env.NODE_ENV === "development") console.info(`[email:log] subject="${message.subject}"\n${message.text}`);
  else console.info(`[email:log] email not sent (provider "log"), subject length ${message.subject.length}`);
  return { status: "not_configured", error: "Email provider is set to 'log' (no email was sent)" };
}

function textToHtml(text: string): string {
  const body = text
    .split(/\n{2,}/)
    .map((p) => `<p style="margin:0 0 14px">${escapeHtml(p).replace(/\n/g, "<br>")}</p>`)
    .join("");
  return `<div style="font-family:Georgia,'Times New Roman',serif;font-size:15px;line-height:1.6;color:#20221F;max-width:600px">${body}</div>`;
}

export function isEmailConfigured(): boolean {
  return process.env.EMAIL_PROVIDER === "resend" && Boolean(process.env.RESEND_API_KEY && process.env.EMAIL_FROM);
}
