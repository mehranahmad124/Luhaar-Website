"use client";

/* eslint-disable @next/next/no-img-element */
import Link from "next/link";
import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { reorderCategories } from "@/lib/admin/actions/categories";
import { Badge } from "@/components/admin/ui";
import { SortableList } from "@/components/admin/client-ui";
import { thumbUrl } from "@/components/admin/media";
import { toast } from "@/components/admin/toast";

export interface CategoryRow {
  id: string;
  name: string;
  slug: string;
  parentId: string | null;
  isPublished: boolean;
  isFeatured: boolean;
  productCount: number;
  cover: { id: string; path: string; alt_text: string } | null;
}

function Row({ c, depth }: { c: CategoryRow; depth: number }) {
  return (
    <div className="flex items-center gap-3" style={{ paddingLeft: depth * 20 }}>
      <div className="h-10 w-10 shrink-0 overflow-hidden rounded bg-admin-hover">{c.cover && <img src={thumbUrl(c.cover)} alt="" className="h-full w-full object-cover" />}</div>
      <div className="min-w-0 flex-1">
        <Link href={`/admin/categories/${c.id}`} className="font-medium hover:underline">
          {c.name}
        </Link>
        <p className="truncate text-xs text-admin-muted">/collections/{c.slug}</p>
      </div>
      <span className="text-xs text-admin-muted tabular-nums">{c.productCount} products</span>
      {c.isFeatured && <Badge tone="violet">featured</Badge>}
      <Badge tone={c.isPublished ? "green" : "amber"}>{c.isPublished ? "published" : "hidden"}</Badge>
    </div>
  );
}

/** Top-level categories are reorderable; subcategories are reorderable within their parent. */
export function CategoryTree({ rows, canWrite }: { rows: CategoryRow[]; canWrite: boolean }) {
  const [items, setItems] = useState(rows);
  const [dirty, setDirty] = useState(false);
  const [pending, start] = useTransition();
  const router = useRouter();

  const childrenOf = (parent: string | null) => items.filter((r) => r.parentId === parent);
  const flatten = (parent: string | null): CategoryRow[] => childrenOf(parent).flatMap((c) => [c, ...flatten(c.id)]);
  const reorderGroup = (parent: string | null, ordered: CategoryRow[]) => {
    const others = items.filter((r) => r.parentId !== parent);
    setItems([...ordered, ...others]);
    setDirty(true);
  };

  const renderGroup = (parent: string | null, depth: number): React.ReactNode => {
    const group = childrenOf(parent);
    if (!group.length) return null;
    return canWrite ? (
      <SortableList
        label={parent ? "Subcategories" : "Categories"}
        items={group}
        getKey={(c) => c.id}
        onChange={(next) => reorderGroup(parent, next)}
        render={(c) => (
          <div>
            <Row c={c} depth={0} />
            {childrenOf(c.id).length > 0 && <div className="mt-2 ml-6">{renderGroup(c.id, depth + 1)}</div>}
          </div>
        )}
      />
    ) : (
      <ul className="space-y-2">
        {group.map((c) => (
          <li key={c.id} className="rounded-md border border-admin-border bg-admin-panel p-2">
            <Row c={c} depth={0} />
            {childrenOf(c.id).length > 0 && <div className="mt-2 ml-6">{renderGroup(c.id, depth + 1)}</div>}
          </li>
        ))}
      </ul>
    );
  };

  return (
    <div className="space-y-4">
      {renderGroup(null, 0)}
      {canWrite && dirty && (
        <div className="sticky bottom-4 flex justify-end">
          <button
            type="button"
            className="admin-btn-primary shadow-lg"
            disabled={pending}
            onClick={() =>
              start(async () => {
                const r = await reorderCategories(flatten(null).map((c) => c.id));
                toast.result(r);
                if (r.ok) {
                  setDirty(false);
                  router.refresh();
                }
              })
            }
          >
            Save order
          </button>
        </div>
      )}
    </div>
  );
}
