import Link from "next/link";
import { notFound } from "next/navigation";
import { requirePermission } from "@/lib/auth/session";
import { isEmailConfigured } from "@/lib/email";
import { INQUIRY_TYPES } from "@/lib/types";
import { formatBytes, formatDateTime } from "@/lib/utils";
import { Card, Notice, PageHeader, StatusBadge } from "@/components/admin/ui";
import { InquiryActions, InquiryNotes, InquiryReply, AttachmentLink, MarkReadOnOpen, NotificationRetry } from "@/components/admin/inquiry-detail";

export const metadata = { title: "Inquiry" };

export default async function InquiryPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/.test(id)) notFound();
  const session = await requirePermission("inquiries.read");
  const db = session.db;
  const { data: inq } = await db.from("inquiries").select("*, product:product_id(slug)").eq("id", id).maybeSingle();
  if (!inq) notFound();

  const [{ data: attachments }, { data: notes }, { data: mail }, { data: staff }] = await Promise.all([
    db.from("inquiry_attachments").select("id, filename, mime_type, size_bytes").eq("inquiry_id", id),
    db.from("inquiry_notes").select("id, body, created_at, author:author_id(full_name, email)").eq("inquiry_id", id).order("created_at"),
    db.from("inquiry_correspondence").select("id, subject, body, delivery_status, error, created_at, sender:sent_by(full_name, email)").eq("inquiry_id", id).order("created_at"),
    db.from("profiles").select("id, full_name, email, user_roles!user_roles_user_id_fkey!inner(role_key)").eq("is_active", true).in("user_roles.role_key", ["super_admin", "inquiry_manager"]),
  ]);

  const canWrite = session.can("inquiries.write");
  const typeLabel = INQUIRY_TYPES.find((t) => t.value === inq.inquiry_type)?.label ?? inq.inquiry_type;
  const productSlug = (inq.product as { slug: string } | null)?.slug;
  const rows: [string, React.ReactNode][] = [
    ["Name", inq.full_name],
    ["Email", <a key="e" href={`mailto:${inq.email}?subject=${encodeURIComponent(`Re: your inquiry ${inq.reference}`)}`} className="text-admin-brand underline">{inq.email}</a>],
    ["Company", inq.company || "—"],
    ["Country", inq.country],
    ["Phone / WhatsApp", inq.phone || "—"],
    ["Inquiry type", typeLabel],
    ["Product", inq.product_name ? <span key="p">{inq.product_name}{inq.product_reference && ` (Ref. ${inq.product_reference})`}{productSlug && <> · <Link href={`/products/${productSlug}`} target="_blank" className="underline">view</Link></>}</span> : "—"],
    ["Quantity", inq.quantity || "—"],
    ["Submitted from", inq.source_path || "—"],
  ];

  return (
    <>
      {canWrite && !inq.is_read && <MarkReadOnOpen id={inq.id} />}
      <PageHeader title={`${inq.reference} · ${inq.full_name}`} description={`Received ${formatDateTime(inq.created_at)}`} crumbs={[{ label: "Customer inquiries", href: "/admin/inquiries" }, { label: inq.reference }]} />
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-[minmax(0,1fr)_22rem]">
        <div className="min-w-0 space-y-6">
          <Card title="Message">
            <p className="text-sm leading-relaxed whitespace-pre-wrap">{inq.message}</p>
            {(attachments ?? []).length > 0 && (
              <div className="mt-5 border-t border-admin-border pt-4">
                <p className="admin-label">Attachments (private — links expire after 2 minutes)</p>
                <ul className="space-y-1 text-sm">
                  {(attachments ?? []).map((a) => (
                    <li key={a.id}>
                      <AttachmentLink id={a.id} label={`${a.filename} (${formatBytes(a.size_bytes)})`} />
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </Card>

          <Card title="Correspondence">
            {(mail ?? []).length === 0 ? (
              <p className="text-sm text-admin-muted">No replies recorded yet.</p>
            ) : (
              <ol className="space-y-4">
                {(mail ?? []).map((m) => (
                  <li key={m.id} className="rounded-md border border-admin-border p-3">
                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-admin-muted">
                      <span>
                        {(m.sender as unknown as { full_name: string; email: string } | null)?.full_name || "Staff"} · {formatDateTime(m.created_at)}
                      </span>
                      <StatusBadge status={m.delivery_status === "skipped" ? "sent outside portal" : m.delivery_status} />
                    </div>
                    <p className="mt-1 text-sm font-medium">{m.subject}</p>
                    <p className="mt-1 text-sm whitespace-pre-wrap">{m.body}</p>
                    {m.error && m.delivery_status !== "skipped" && <p className="mt-1 text-xs text-red-600">{m.error}</p>}
                  </li>
                ))}
              </ol>
            )}
            {canWrite && (
              <div className="mt-5 border-t border-admin-border pt-4">
                {!isEmailConfigured() && (
                  <div className="mb-3">
                    <Notice tone="warning">Email sending is not configured. Replies written here will be saved but not delivered — use “Record a reply sent elsewhere” after replying from your email program.</Notice>
                  </div>
                )}
                <InquiryReply id={inq.id} reference={inq.reference} name={inq.full_name} />
              </div>
            )}
          </Card>

          <Card title="Internal notes" description="Visible to staff only. Never sent to the customer.">
            <InquiryNotes
              id={inq.id}
              canWrite={canWrite}
              notes={(notes ?? []).map((n) => ({ id: n.id, body: n.body, createdAt: n.created_at, author: (n.author as unknown as { full_name: string; email: string } | null)?.full_name || "Staff" }))}
            />
          </Card>
        </div>

        <aside className="space-y-6">
          <Card title="Status">
            <InquiryActions
              id={inq.id}
              status={inq.status}
              isRead={inq.is_read}
              assignedTo={inq.assigned_to}
              staff={(staff ?? []).map((s) => ({ id: s.id as string, name: (s.full_name as string) || (s.email as string) }))}
              canWrite={canWrite}
              canDelete={session.can("inquiries.delete")}
            />
          </Card>
          <Card title="Details">
            <dl className="space-y-2.5 text-sm">
              {rows.map(([k, v]) => (
                <div key={k}>
                  <dt className="text-xs text-admin-muted">{k}</dt>
                  <dd className="break-words">{v}</dd>
                </div>
              ))}
            </dl>
          </Card>
          <Card title="Email notifications">
            <dl className="space-y-2 text-sm">
              <div className="flex items-center justify-between">
                <dt>Business notification</dt>
                <dd>
                  <StatusBadge status={inq.notification_status} />
                </dd>
              </div>
              {inq.notification_error && <p className="text-xs text-admin-muted">{inq.notification_error}</p>}
              {canWrite && ["failed", "not_configured", "pending"].includes(inq.notification_status as string) && <NotificationRetry id={inq.id as string} />}
              <div className="flex items-center justify-between">
                <dt>Customer acknowledgment</dt>
                <dd>
                  <StatusBadge status={inq.acknowledgment_status} />
                </dd>
              </div>
            </dl>
          </Card>
        </aside>
      </div>
    </>
  );
}
