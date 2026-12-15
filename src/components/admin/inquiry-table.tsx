"use client";

import Link from "next/link";
import { useState } from "react";
import { setInquiryStatus, trashInquiries } from "@/lib/admin/actions/inquiries";
import { INQUIRY_STATUSES, INQUIRY_TYPES } from "@/lib/types";
import { cn, formatDateTime } from "@/lib/utils";
import { StatusBadge } from "@/components/admin/ui";
import { ActionButton, ConfirmButton } from "@/components/admin/client-ui";

export interface InquiryRow {
  id: string;
  reference: string;
  name: string;
  email: string;
  company: string;
  country: string;
  type: string;
  product: string;
  status: string;
  isRead: boolean;
  createdAt: string;
  notification: string;
  assignee: string | null;
}

export function InquiryTable({ rows, canWrite, canDelete }: { rows: InquiryRow[]; canWrite: boolean; canDelete: boolean }) {
  const [selected, setSelected] = useState<string[]>([]);
  const [bulkStatus, setBulkStatus] = useState("in_progress");
  const all = selected.length === rows.length && rows.length > 0;
  const typeLabel = (t: string) => INQUIRY_TYPES.find((x) => x.value === t)?.label.replace(" Inquiry", "") ?? t;

  return (
    <div className="admin-card overflow-hidden">
      {(canWrite || canDelete) && selected.length > 0 && (
        <div className="flex flex-wrap items-center gap-2 border-b border-admin-border bg-admin-hover px-3 py-2 text-sm">
          <span className="font-medium">{selected.length} selected</span>
          {canWrite && (
            <>
              <label htmlFor="bulk-status" className="sr-only">
                New status
              </label>
              <select id="bulk-status" className="admin-input h-8 w-40" value={bulkStatus} onChange={(e) => setBulkStatus(e.target.value)}>
                {INQUIRY_STATUSES.map((s) => (
                  <option key={s.value} value={s.value}>
                    {s.label}
                  </option>
                ))}
              </select>
              <ActionButton className="admin-btn-secondary h-8" action={async () => { const r = await setInquiryStatus(selected, bulkStatus); if (r.ok) setSelected([]); return r; }}>
                Set status
              </ActionButton>
            </>
          )}
          {canDelete && (
            <ConfirmButton className="admin-btn-ghost h-8 text-red-600" title={`Move ${selected.length} inquiry(ies) to the trash?`} description="They can be restored from Backup & Recovery → Trash." confirmLabel="Move to trash" action={() => trashInquiries(selected)} onDone={(r) => r.ok && setSelected([])}>
              Delete
            </ConfirmButton>
          )}
        </div>
      )}
      <div className="overflow-x-auto">
        <table className="admin-table">
          <thead>
            <tr>
              {(canWrite || canDelete) && (
                <th scope="col" className="w-8">
                  <input type="checkbox" aria-label="Select all" checked={all} onChange={(e) => setSelected(e.target.checked ? rows.map((r) => r.id) : [])} />
                </th>
              )}
              <th scope="col">From</th>
              <th scope="col">Type / product</th>
              <th scope="col">Country</th>
              <th scope="col">Status</th>
              <th scope="col">Received</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.id} className={cn(!r.isRead && "font-semibold")}>
                {(canWrite || canDelete) && (
                  <td>
                    <input type="checkbox" aria-label={`Select ${r.reference}`} checked={selected.includes(r.id)} onChange={(e) => setSelected((s) => (e.target.checked ? [...s, r.id] : s.filter((x) => x !== r.id)))} />
                  </td>
                )}
                <td>
                  <Link href={`/admin/inquiries/${r.id}`} className="hover:underline">
                    {!r.isRead && <span className="mr-1.5 inline-block h-2 w-2 rounded-full bg-admin-brand" aria-label="Unread" />}
                    {r.name}
                  </Link>
                  <p className="text-xs font-normal text-admin-muted">
                    {r.reference} · {r.company || r.email}
                  </p>
                </td>
                <td className="font-normal">
                  {typeLabel(r.type)}
                  {r.product && <p className="max-w-56 truncate text-xs text-admin-muted">{r.product}</p>}
                </td>
                <td className="font-normal">{r.country}</td>
                <td>
                  <StatusBadge status={r.status} />
                  {r.notification === "failed" && <p className="mt-1 text-[0.7rem] font-normal text-red-600">notification failed</p>}
                  {r.assignee && <p className="mt-1 text-[0.7rem] font-normal text-admin-muted">→ {r.assignee}</p>}
                </td>
                <td className="text-xs font-normal whitespace-nowrap text-admin-muted">{formatDateTime(r.createdAt)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
