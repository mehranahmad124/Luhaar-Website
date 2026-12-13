"use client";

/* eslint-disable @next/next/no-img-element */
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { Copy, Eye, Loader2, Star } from "lucide-react";
import { duplicateProduct, setProductFlags, setProductStatus, trashProducts } from "@/lib/admin/actions/products";
import { mediaUrl } from "@/lib/media";
import { formatDateTime } from "@/lib/utils";
import { EmptyState, StatusBadge } from "@/components/admin/ui";
import { ConfirmButton } from "@/components/admin/client-ui";
import { toast } from "@/components/admin/toast";

export interface ProductRow {
  id: string;
  name: string;
  sku: string;
  slug: string;
  status: string;
  isFeatured: boolean;
  isNew: boolean;
  category: string | null;
  thumb: string | null;
  updatedAt: string;
}

export function ProductTable({ rows, canPublish, canDelete, canWrite }: { rows: ProductRow[]; canPublish: boolean; canDelete: boolean; canWrite: boolean }) {
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [pending, start] = useTransition();
  const router = useRouter();
  const ids = [...selected];
  const allChecked = rows.length > 0 && selected.size === rows.length;

  const run = (fn: () => Promise<{ ok: boolean; message?: string; error?: string }>) =>
    start(async () => {
      const r = await fn();
      toast.result(r);
      if (r.ok) setSelected(new Set());
      router.refresh();
    });

  if (rows.length === 0) {
    return (
      <EmptyState
        title="No products found"
        description="Try different filters, or add your first product with its original photographs."
        action={
          canWrite ? (
            <Link href="/admin/products/new" className="admin-btn-primary">
              Add New Product
            </Link>
          ) : undefined
        }
      />
    );
  }

  return (
    <div className="admin-card overflow-hidden">
      {selected.size > 0 && (
        <div className="flex flex-wrap items-center gap-2 border-b border-admin-border bg-blue-50/60 px-3 py-2 text-sm dark:bg-blue-950/30" role="region" aria-label="Bulk actions">
          <span className="mr-2 font-medium">{selected.size} selected</span>
          {pending && <Loader2 className="h-4 w-4 animate-spin" aria-label="Working" />}
          {canPublish && (
            <>
              <button type="button" className="admin-btn-secondary h-8" onClick={() => run(() => setProductStatus(ids, "published"))}>
                Publish
              </button>
              <button type="button" className="admin-btn-secondary h-8" onClick={() => run(() => setProductStatus(ids, "draft"))}>
                Unpublish
              </button>
              <button type="button" className="admin-btn-secondary h-8" onClick={() => run(() => setProductStatus(ids, "archived"))}>
                Archive
              </button>
            </>
          )}
          {canWrite && (
            <>
              <button type="button" className="admin-btn-secondary h-8" onClick={() => run(() => setProductFlags(ids, { is_featured: true }))}>
                Feature
              </button>
              <button type="button" className="admin-btn-secondary h-8" onClick={() => run(() => setProductFlags(ids, { is_featured: false }))}>
                Unfeature
              </button>
            </>
          )}
          {canDelete && (
            <ConfirmButton
              className="admin-btn-danger h-8"
              title={`Move ${selected.size} product(s) to the trash?`}
              description="They will disappear from the website immediately. You can restore them from Backup & Recovery → Trash."
              confirmLabel="Move to trash"
              action={() => trashProducts(ids)}
              onDone={(r) => r.ok && setSelected(new Set())}
            >
              Delete
            </ConfirmButton>
          )}
        </div>
      )}
      <div className="overflow-x-auto">
        <table className="admin-table">
          <thead>
            <tr>
              <th className="w-10">
                <input
                  type="checkbox"
                  aria-label="Select all products on this page"
                  checked={allChecked}
                  onChange={(e) => setSelected(e.target.checked ? new Set(rows.map((r) => r.id)) : new Set())}
                />
              </th>
              <th>Product</th>
              <th>Reference</th>
              <th>Category</th>
              <th>Status</th>
              <th>Updated</th>
              <th className="text-right">
                <span className="sr-only">Actions</span>
              </th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.id}>
                <td>
                  <input
                    type="checkbox"
                    aria-label={`Select ${r.name}`}
                    checked={selected.has(r.id)}
                    onChange={(e) => {
                      const next = new Set(selected);
                      if (e.target.checked) next.add(r.id);
                      else next.delete(r.id);
                      setSelected(next);
                    }}
                  />
                </td>
                <td>
                  <div className="flex items-center gap-3">
                    <div className="h-10 w-10 shrink-0 overflow-hidden rounded bg-admin-hover">
                      {r.thumb && <img src={mediaUrl(r.thumb.replace(/\.webp$/, "-thumb.webp"))} alt="" className="h-full w-full object-cover" loading="lazy" />}
                    </div>
                    <div className="min-w-0">
                      <Link href={`/admin/products/${r.id}`} className="font-medium hover:underline">
                        {r.name}
                      </Link>
                      <div className="flex gap-1.5 text-xs text-admin-muted">
                        {r.isFeatured && (
                          <span className="inline-flex items-center gap-0.5">
                            <Star className="h-3 w-3 fill-current text-amber-500" aria-hidden /> Featured
                          </span>
                        )}
                        {r.isNew && <span>New arrival</span>}
                        {!r.thumb && <span className="text-amber-600">No image</span>}
                      </div>
                    </div>
                  </div>
                </td>
                <td className="font-mono text-xs">{r.sku}</td>
                <td className="text-admin-muted">{r.category ?? <span className="text-amber-600">None</span>}</td>
                <td>
                  <StatusBadge status={r.status} />
                </td>
                <td className="text-xs whitespace-nowrap text-admin-muted">{formatDateTime(r.updatedAt)}</td>
                <td>
                  <div className="flex justify-end gap-1">
                    <Link href={`/preview/product/${r.id}`} target="_blank" className="admin-btn-ghost h-8 px-2" title="Preview" aria-label={`Preview ${r.name}`}>
                      <Eye className="h-4 w-4" aria-hidden />
                    </Link>
                    {canWrite && (
                      <button
                        type="button"
                        className="admin-btn-ghost h-8 px-2"
                        title="Duplicate"
                        aria-label={`Duplicate ${r.name}`}
                        onClick={() =>
                          start(async () => {
                            const res = await duplicateProduct(r.id);
                            toast.result(res);
                            if (res.ok && res.data) router.push(`/admin/products/${res.data.id}`);
                          })
                        }
                      >
                        <Copy className="h-4 w-4" aria-hidden />
                      </button>
                    )}
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
