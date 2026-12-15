"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Loader2, Paperclip } from "lucide-react";
import { addInquiryNote, assignInquiry, dismissInquiryNotification, getAttachmentUrl, logExternalReply, replyToInquiry, resendInquiryNotification, setInquiryRead, setInquiryStatus, trashInquiries } from "@/lib/admin/actions/inquiries";
import { INQUIRY_STATUSES } from "@/lib/types";
import { formatDateTime } from "@/lib/utils";
import { Field } from "@/components/admin/ui";
import { ConfirmButton } from "@/components/admin/client-ui";
import { toast } from "@/components/admin/toast";

/** Marks the inquiry as read the first time it is opened. */
export function MarkReadOnOpen({ id }: { id: string }) {
  const done = useRef(false);
  const router = useRouter();
  useEffect(() => {
    if (done.current) return;
    done.current = true;
    void setInquiryRead(id, true).then(() => router.refresh());
  }, [id, router]);
  return null;
}

export function AttachmentLink({ id, label }: { id: string; label: string }) {
  const [pending, start] = useTransition();
  return (
    <button
      type="button"
      className="inline-flex items-center gap-1.5 text-admin-brand underline"
      disabled={pending}
      onClick={() =>
        start(async () => {
          const r = await getAttachmentUrl(id);
          if (r.ok && r.data) window.open(r.data, "_blank", "noopener,noreferrer");
          else if (!r.ok) toast.error(r.error);
        })
      }
    >
      {pending ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden /> : <Paperclip className="h-4 w-4" aria-hidden />}
      {label}
    </button>
  );
}

export function InquiryActions({
  id, status, isRead, assignedTo, staff, canWrite, canDelete,
}: { id: string; status: string; isRead: boolean; assignedTo: string | null; staff: { id: string; name: string }[]; canWrite: boolean; canDelete: boolean }) {
  const [pending, start] = useTransition();
  const router = useRouter();
  const run = (fn: () => Promise<{ ok: boolean; message?: string; error?: string }>) =>
    start(async () => {
      const r = await fn();
      toast.result(r);
      router.refresh();
    });

  return (
    <fieldset disabled={!canWrite || pending} className="space-y-3">
      <Field label="Status" htmlFor="inq-status">
        <select id="inq-status" className="admin-input" value={status} onChange={(e) => run(() => setInquiryStatus([id], e.target.value))}>
          {INQUIRY_STATUSES.map((s) => (
            <option key={s.value} value={s.value}>
              {s.label}
            </option>
          ))}
        </select>
      </Field>
      <Field label="Assigned to" htmlFor="inq-assign">
        <select id="inq-assign" className="admin-input" value={assignedTo ?? ""} onChange={(e) => run(() => assignInquiry(id, e.target.value || null))}>
          <option value="">— Unassigned —</option>
          {staff.map((s) => (
            <option key={s.id} value={s.id}>
              {s.name}
            </option>
          ))}
        </select>
      </Field>
      <button type="button" className="admin-btn-secondary w-full" onClick={() => run(() => setInquiryRead(id, !isRead))}>
        Mark as {isRead ? "unread" : "read"}
      </button>
      {canDelete && (
        <ConfirmButton className="admin-btn-ghost w-full text-red-600" title="Move this inquiry to the trash?" description="It can be restored from Backup & Recovery → Trash, where it can also be deleted permanently." confirmLabel="Move to trash" action={() => trashInquiries([id])} onDone={(r) => r.ok && router.push("/admin/inquiries")}>
          Delete inquiry
        </ConfirmButton>
      )}
    </fieldset>
  );
}

export function InquiryNotes({ id, notes, canWrite }: { id: string; notes: { id: string; body: string; createdAt: string; author: string }[]; canWrite: boolean }) {
  const [body, setBody] = useState("");
  const [pending, start] = useTransition();
  const router = useRouter();
  return (
    <div className="space-y-3">
      {notes.length === 0 && <p className="text-sm text-admin-muted">No notes yet.</p>}
      {notes.map((n) => (
        <div key={n.id} className="rounded-md bg-admin-hover p-3 text-sm">
          <p className="text-xs text-admin-muted">
            {n.author} · {formatDateTime(n.createdAt)}
          </p>
          <p className="mt-1 whitespace-pre-wrap">{n.body}</p>
        </div>
      ))}
      {canWrite && (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            start(async () => {
              const r = await addInquiryNote(id, body);
              toast.result(r);
              if (r.ok) {
                setBody("");
                router.refresh();
              }
            });
          }}
          className="space-y-2"
        >
          <label htmlFor="inq-note" className="sr-only">
            New note
          </label>
          <textarea id="inq-note" rows={3} className="admin-textarea" placeholder="Add an internal note…" value={body} onChange={(e) => setBody(e.target.value)} />
          <button type="submit" className="admin-btn-secondary" disabled={pending || !body.trim()}>
            Add note
          </button>
        </form>
      )}
    </div>
  );
}

export function InquiryReply({ id, reference, name }: { id: string; reference: string; name: string }) {
  const [subject, setSubject] = useState(`Re: your inquiry ${reference}`);
  const [body, setBody] = useState(`Dear ${name},\n\nThank you for contacting Craftvik.\n\n`);
  const [pending, start] = useTransition();
  const router = useRouter();
  const send = (external: boolean) =>
    start(async () => {
      const r = external ? await logExternalReply(id, { subject, body }) : await replyToInquiry(id, { subject, body });
      toast.result(r);
      router.refresh();
      if (r.ok) setBody(`Dear ${name},\n\n`);
    });
  return (
    <div className="space-y-3">
      <Field label="Subject" htmlFor="reply-subject">
        <input id="reply-subject" className="admin-input" value={subject} onChange={(e) => setSubject(e.target.value)} />
      </Field>
      <Field label="Reply" htmlFor="reply-body">
        <textarea id="reply-body" rows={8} className="admin-textarea" value={body} onChange={(e) => setBody(e.target.value)} />
      </Field>
      <div className="flex flex-wrap gap-2">
        <button type="button" className="admin-btn-primary" disabled={pending} onClick={() => send(false)}>
          {pending && <Loader2 className="h-4 w-4 animate-spin" aria-hidden />} Send reply by email
        </button>
        <button type="button" className="admin-btn-ghost" disabled={pending} onClick={() => send(true)}>
          Record a reply sent elsewhere
        </button>
      </div>
    </div>
  );
}

/** Buttons shown when the business notification email for an inquiry failed. */
export function NotificationRetry({ id }: { id: string }) {
  const [pending, start] = useTransition();
  const router = useRouter();
  const run = (fn: () => Promise<{ ok: boolean; message?: string; error?: string }>) =>
    start(async () => {
      toast.result(await fn());
      router.refresh();
    });
  return (
    <div className="flex flex-wrap gap-2 pt-1">
      <button type="button" className="admin-btn-secondary" disabled={pending} onClick={() => run(() => resendInquiryNotification(id))}>
        {pending && <Loader2 className="h-4 w-4 animate-spin" aria-hidden />} Resend email
      </button>
      <button type="button" className="admin-btn-ghost text-admin-muted" disabled={pending} onClick={() => run(() => dismissInquiryNotification(id))} title="Clear the warning without sending an email">
        Dismiss
      </button>
    </div>
  );
}
