"use server";

import { z } from "zod";
import { audit, dbError, runAction, UserError, type ActionResult } from "@/lib/admin/core";
import { sendEmail } from "@/lib/email";
import { businessNotification } from "@/lib/email/templates";
import { INQUIRY_BUCKET } from "@/lib/media";
import { createServiceClient } from "@/lib/supabase/server";
import { INQUIRY_STATUSES, INQUIRY_TYPES, type InquiryStatus, type InquiryType } from "@/lib/types";

const id = z.string().uuid();
const statusEnum = z.enum(INQUIRY_STATUSES.map((s) => s.value) as [InquiryStatus, ...InquiryStatus[]]);

export async function setInquiryRead(inquiryId: string, isRead: boolean): Promise<ActionResult> {
  return runAction("inquiries.write", async (session) => {
    const patch: Record<string, unknown> = { is_read: isRead };
    const { data: row } = await session.db.from("inquiries").select("status").eq("id", id.parse(inquiryId)).single();
    if (isRead && row?.status === "new") patch.status = "read";
    if (!isRead && row?.status === "read") patch.status = "new";
    const { error } = await session.db.from("inquiries").update(patch).eq("id", inquiryId);
    if (error) dbError(error, "Updating inquiry");
    return { ok: true, message: isRead ? "Marked as read" : "Marked as unread" };
  });
}

export async function setInquiryStatus(ids: string[], status: string): Promise<ActionResult> {
  return runAction("inquiries.write", async (session) => {
    const list = z.array(id).min(1).max(500).parse(ids);
    const s = statusEnum.parse(status);
    const { error } = await session.db.from("inquiries").update({ status: s, is_read: s === "new" ? false : true }).in("id", list);
    if (error) dbError(error, "Updating status");
    await audit(session, "inquiry.status", "inquiry", list.length === 1 ? list[0]! : null, { status: s, count: list.length });
    return { ok: true, message: `Status set to “${INQUIRY_STATUSES.find((x) => x.value === s)?.label}”` };
  });
}

export async function assignInquiry(inquiryId: string, userId: string | null): Promise<ActionResult> {
  return runAction("inquiries.write", async (session) => {
    const { error } = await session.db.from("inquiries").update({ assigned_to: userId ? id.parse(userId) : null }).eq("id", id.parse(inquiryId));
    if (error) dbError(error, "Assigning inquiry");
    await audit(session, "inquiry.assign", "inquiry", inquiryId, { assigned_to: userId });
    return { ok: true, message: userId ? "Inquiry assigned" : "Assignment removed" };
  });
}

export async function addInquiryNote(inquiryId: string, body: string): Promise<ActionResult> {
  return runAction("inquiries.write", async (session) => {
    const text = z.string().trim().min(1, "Write a note first").max(5000).parse(body);
    const { error } = await session.db.from("inquiry_notes").insert({ inquiry_id: id.parse(inquiryId), author_id: session.user.id, body: text });
    if (error) dbError(error, "Saving note");
    await audit(session, "inquiry.note", "inquiry", inquiryId);
    return { ok: true, message: "Note added" };
  });
}

const replySchema = z.object({
  subject: z.string().trim().min(1, "Subject is required").max(200),
  body: z.string().trim().min(1, "Write a message").max(10000),
});

/**
 * Sends a reply by email and records it with its real delivery outcome. A reply is only
 * marked "sent" when the provider accepted it; otherwise the status explains why.
 */
export async function replyToInquiry(inquiryId: string, input: unknown): Promise<ActionResult<{ delivery: string }>> {
  return runAction("inquiries.write", async (session) => {
    const data = replySchema.parse(input);
    const { data: inquiry } = await session.db.from("inquiries").select("id, email, reference, status").eq("id", id.parse(inquiryId)).single();
    if (!inquiry) throw new UserError("Inquiry not found.");
    const { data: settings } = await session.db.from("site_settings").select("value").eq("key", "inquiry").maybeSingle();
    const replyTo = (settings?.value as { recipient_email?: string } | null)?.recipient_email;

    const result = await sendEmail({ to: inquiry.email as string, subject: data.subject, text: data.body, replyTo });
    const { error } = await session.db.from("inquiry_correspondence").insert({
      inquiry_id: inquiry.id,
      direction: "outbound",
      subject: data.subject,
      body: data.body,
      sent_by: session.user.id,
      delivery_status: result.status,
      provider_message_id: result.status === "sent" ? result.id : null,
      error: result.status === "sent" ? null : result.error.slice(0, 300),
    });
    if (error) dbError(error, "Recording reply");
    if (result.status === "sent" && ["new", "read", "in_progress"].includes(inquiry.status as string)) {
      await session.db.from("inquiries").update({ status: "replied", is_read: true }).eq("id", inquiry.id);
    }
    await audit(session, "inquiry.reply", "inquiry", inquiryId, { delivery: result.status });

    if (result.status === "sent") return { ok: true, message: "Reply sent by email", data: { delivery: "sent" } };
    if (result.status === "not_configured") throw new UserError("Email sending is not configured, so the reply was NOT sent. It has been saved in the history — copy it into your email program, or configure the email provider.");
    throw new UserError(`The email provider rejected the reply (${result.error.slice(0, 120)}). It was saved in the history but NOT delivered.`);
  });
}

/**
 * Sends the "new inquiry" notification email to the business inbox again — for inquiries whose
 * first notification failed. Records the new outcome on the inquiry.
 */
export async function resendInquiryNotification(inquiryId: string): Promise<ActionResult> {
  return runAction("inquiries.write", async (session) => {
    const { data: inq } = await session.db
      .from("inquiries")
      .select("id, reference, full_name, email, company, country, phone, inquiry_type, product_name, product_reference, quantity, message")
      .eq("id", id.parse(inquiryId))
      .single();
    if (!inq) throw new UserError("Inquiry not found.");
    const { data: settings } = await session.db.from("site_settings").select("value").eq("key", "inquiry").maybeSingle();
    const to = (settings?.value as { recipient_email?: string } | null)?.recipient_email;
    if (!to) throw new UserError("No notification email address is set. Add one in Website Settings → Inquiries.");
    const { count } = await session.db.from("inquiry_attachments").select("id", { count: "exact", head: true }).eq("inquiry_id", inq.id);
    const type = (INQUIRY_TYPES.some((t) => t.value === inq.inquiry_type) ? inq.inquiry_type : "general") as InquiryType;
    const mail = businessNotification({
      id: inq.id as string,
      reference: inq.reference as string,
      fullName: inq.full_name as string,
      email: inq.email as string,
      company: (inq.company as string | null) ?? undefined,
      country: inq.country as string,
      phone: (inq.phone as string | null) ?? undefined,
      inquiryType: type,
      productName: (inq.product_name as string | null) ?? undefined,
      productReference: (inq.product_reference as string | null) ?? undefined,
      quantity: (inq.quantity as string | null) ?? undefined,
      message: inq.message as string,
      hasAttachment: (count ?? 0) > 0,
    });
    const result = await sendEmail({ to, subject: mail.subject, text: mail.text, replyTo: inq.email as string });
    const { error } = await session.db
      .from("inquiries")
      .update({ notification_status: result.status, notification_error: result.status === "sent" ? null : result.error.slice(0, 500) })
      .eq("id", inq.id);
    if (error) dbError(error, "Recording the email result");
    await audit(session, "inquiry.notification_resend", "inquiry", inquiryId, { delivery: result.status });
    if (result.status === "sent") return { ok: true, message: `Notification email sent to ${to}` };
    if (result.status === "not_configured") throw new UserError("Email sending is not configured, so nothing was sent.");
    throw new UserError(`The email provider rejected it again (${result.error.slice(0, 140)}).`);
  });
}

/** Clears a failed notification without sending anything (for test inquiries or ones already handled). */
export async function dismissInquiryNotification(inquiryId: string): Promise<ActionResult> {
  return runAction("inquiries.write", async (session) => {
    const who = session.profile.full_name || session.profile.email;
    const when = new Date().toISOString().slice(0, 10);
    const { error } = await session.db
      .from("inquiries")
      .update({ notification_status: "skipped", notification_error: `Failed notification dismissed by ${who} on ${when} — no email was sent.` })
      .eq("id", id.parse(inquiryId))
      .in("notification_status", ["failed", "not_configured", "pending"]);
    if (error) dbError(error, "Dismissing the notification");
    await audit(session, "inquiry.notification_dismiss", "inquiry", inquiryId);
    return { ok: true, message: "Failed notification dismissed" };
  });
}

/** Records a reply that was sent outside the portal (e.g. from Gmail), for a complete history. */
export async function logExternalReply(inquiryId: string, input: unknown): Promise<ActionResult> {
  return runAction("inquiries.write", async (session) => {
    const data = replySchema.parse(input);
    const { error } = await session.db.from("inquiry_correspondence").insert({
      inquiry_id: id.parse(inquiryId), direction: "outbound", subject: data.subject, body: data.body, sent_by: session.user.id, delivery_status: "skipped", error: "Sent outside the portal",
    });
    if (error) dbError(error, "Recording reply");
    await session.db.from("inquiries").update({ status: "replied", is_read: true }).eq("id", inquiryId).in("status", ["new", "read", "in_progress"]);
    await audit(session, "inquiry.reply_logged", "inquiry", inquiryId);
    return { ok: true, message: "Reply recorded" };
  });
}

/** Short-lived signed link to a private customer attachment. */
export async function getAttachmentUrl(attachmentId: string): Promise<ActionResult<string>> {
  return runAction("inquiries.read", async (session) => {
    const { data: att } = await session.db.from("inquiry_attachments").select("path, filename, inquiry_id").eq("id", id.parse(attachmentId)).single();
    if (!att) throw new UserError("Attachment not found.");
    const { data, error } = await session.db.storage.from(INQUIRY_BUCKET).createSignedUrl(att.path as string, 120, { download: att.filename as string });
    if (error || !data) throw new UserError("Could not open the attachment.");
    await audit(session, "inquiry.attachment_view", "inquiry", att.inquiry_id as string, { attachment: attachmentId });
    return { ok: true, data: data.signedUrl };
  });
}

export async function trashInquiries(ids: string[]): Promise<ActionResult> {
  return runAction("inquiries.delete", async (session) => {
    const list = z.array(id).min(1).max(500).parse(ids);
    const { error } = await session.db.from("inquiries").update({ deleted_at: new Date().toISOString() }).in("id", list);
    if (error) dbError(error, "Deleting inquiries");
    await audit(session, "inquiry.delete", "inquiry", list.length === 1 ? list[0]! : null, { count: list.length });
    return { ok: true, message: `${list.length} inquiry(ies) moved to trash` };
  });
}

export async function restoreInquiry(inquiryId: string): Promise<ActionResult> {
  return runAction("inquiries.delete", async (session) => {
    const { error } = await session.db.from("inquiries").update({ deleted_at: null }).eq("id", id.parse(inquiryId));
    if (error) dbError(error, "Restoring inquiry");
    await audit(session, "inquiry.restore", "inquiry", inquiryId);
    return { ok: true, message: "Inquiry restored" };
  });
}

/** Permanent deletion, including private attachment files (e.g. for data-removal requests). */
export async function purgeInquiry(inquiryId: string): Promise<ActionResult> {
  return runAction("inquiries.delete", async (session) => {
    const iid = id.parse(inquiryId);
    const { data: row } = await session.db.from("inquiries").select("reference, deleted_at").eq("id", iid).single();
    if (!row?.deleted_at) throw new UserError("Only inquiries in the trash can be deleted permanently.");
    const { data: files } = await session.db.from("inquiry_attachments").select("path").eq("inquiry_id", iid);
    if (files?.length) await createServiceClient().storage.from(INQUIRY_BUCKET).remove(files.map((f) => f.path as string));
    const { error } = await session.db.from("inquiries").delete().eq("id", iid);
    if (error) dbError(error, "Deleting inquiry");
    await audit(session, "inquiry.purge", "inquiry", iid, { reference: row.reference });
    return { ok: true, message: "Inquiry permanently deleted" };
  });
}
