import "server-only";
import { randomUUID } from "node:crypto";
import type { SupabaseClient } from "@supabase/supabase-js";
import { sendEmail } from "@/lib/email";
import { businessNotification, customerAcknowledgment } from "@/lib/email/templates";
import { INQUIRY_BUCKET } from "@/lib/media";
import { DEFAULT_BUSINESS } from "@/lib/data/defaults";
import { hashValue } from "@/lib/server/request";
import type { InquirySettings } from "@/lib/types";
import { safeFilename, type InquiryData } from "@/lib/validation/inquiry";

export interface IntakeResult {
  id: string;
  reference: string;
  duplicate: boolean;
  notificationStatus: "sent" | "failed" | "not_configured" | "skipped";
}

const DEFAULT_INQUIRY_SETTINGS: InquirySettings = {
  recipient_email: DEFAULT_BUSINESS.email,
  notify_on_new: true,
  send_acknowledgment: false,
  acknowledgment_subject: "We have received your inquiry",
  acknowledgment_body: "Thank you for contacting Forged Lore. We have received your message and will reply by email.",
};

/**
 * Persists a validated inquiry FIRST, then attempts notifications. If email fails the
 * inquiry is kept and its notification status records exactly what happened.
 */
export async function intakeInquiry(
  db: SupabaseClient,
  data: InquiryData,
  attachment: { file: File; bytes: Buffer } | null,
  sourcePath: string | null,
): Promise<IntakeResult> {
  const fingerprint = hashValue(`${data.email}|${data.inquiryType}|${data.message.slice(0, 500)}`, "inquiry");

  // Duplicate protection: the same message from the same address within 10 minutes.
  const since = new Date(Date.now() - 10 * 60 * 1000).toISOString();
  const { data: existing } = await db
    .from("inquiries")
    .select("id, reference, notification_status")
    .eq("submission_fingerprint", fingerprint)
    .gte("created_at", since)
    .limit(1)
    .maybeSingle();
  if (existing) {
    return { id: existing.id as string, reference: existing.reference as string, duplicate: true, notificationStatus: existing.notification_status as IntakeResult["notificationStatus"] };
  }

  let productId: string | null = null;
  if (data.productReference) {
    const { data: product } = await db.from("products").select("id").ilike("sku", data.productReference).is("deleted_at", null).maybeSingle();
    productId = (product?.id as string) ?? null;
  }

  const { data: row, error } = await db
    .from("inquiries")
    .insert({
      full_name: data.fullName,
      email: data.email,
      company: data.company ?? null,
      country: data.country,
      phone: data.phone ?? null,
      inquiry_type: data.inquiryType,
      product_id: productId,
      product_name: data.productName ?? null,
      product_reference: data.productReference ?? null,
      quantity: data.quantity ?? null,
      message: data.message,
      submission_fingerprint: fingerprint,
      source_path: sourcePath?.slice(0, 200) ?? null,
    })
    .select("id, reference")
    .single();
  if (error || !row) throw new Error(`Could not save inquiry: ${error?.message}`);
  const id = row.id as string;
  const reference = row.reference as string;

  let attachmentSaved = false;
  if (attachment) {
    const path = `${id}/${randomUUID()}-${safeFilename(attachment.file.name)}`;
    const upload = await db.storage.from(INQUIRY_BUCKET).upload(path, attachment.bytes, { contentType: attachment.file.type, upsert: false });
    if (upload.error) {
      console.error("[inquiry] attachment upload failed", upload.error.message);
    } else {
      await db.from("inquiry_attachments").insert({ inquiry_id: id, path, filename: safeFilename(attachment.file.name), mime_type: attachment.file.type, size_bytes: attachment.file.size });
      attachmentSaved = true;
    }
  }

  const [{ data: settingsRow }, { data: businessRow }] = await Promise.all([
    db.from("site_settings").select("value").eq("key", "inquiry").maybeSingle(),
    db.from("site_settings").select("value").eq("key", "business").maybeSingle(),
  ]);
  const settings = { ...DEFAULT_INQUIRY_SETTINGS, ...((settingsRow?.value as Partial<InquirySettings>) ?? {}) };
  const businessName = ((businessRow?.value as { name?: string })?.name ?? DEFAULT_BUSINESS.name) || DEFAULT_BUSINESS.name;
  const summary = { ...data, id, reference, hasAttachment: attachmentSaved };

  let notificationStatus: IntakeResult["notificationStatus"] = "skipped";
  let notificationError: string | null = null;
  if (settings.notify_on_new && settings.recipient_email) {
    const mail = businessNotification(summary);
    const result = await sendEmail({ to: settings.recipient_email, subject: mail.subject, text: mail.text, replyTo: data.email });
    notificationStatus = result.status;
    notificationError = result.status === "sent" ? null : result.error;
  }

  let ackStatus: "sent" | "failed" | "not_configured" | "skipped" = "skipped";
  if (settings.send_acknowledgment) {
    const mail = customerAcknowledgment(summary, settings.acknowledgment_subject, settings.acknowledgment_body, businessName);
    const result = await sendEmail({ to: data.email, subject: mail.subject, text: mail.text, replyTo: settings.recipient_email });
    ackStatus = result.status;
  }

  await db.from("inquiries").update({ notification_status: notificationStatus, notification_error: notificationError, acknowledgment_status: ackStatus }).eq("id", id);
  await db.from("analytics_events").insert({ event_type: "inquiry", path: sourcePath?.slice(0, 200) ?? "/contact", product_id: productId });

  return { id, reference, duplicate: false, notificationStatus };
}
