"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { CornerDownRight, Plus, X } from "lucide-react";
import { saveNavigation, saveSocialLinks } from "@/lib/admin/actions/content";
import type { SocialLink } from "@/lib/types";
import { isSafeLink } from "@/lib/urls";
import { Card } from "@/components/admin/ui";
import { SortableList } from "@/components/admin/client-ui";
import { toast } from "@/components/admin/toast";

export interface MenuItem {
  key: string;
  parent_key: string | null;
  label: string;
  url: string;
  auto_categories: boolean;
  open_in_new_tab: boolean;
  is_visible: boolean;
}

/** Two-level menu editor: top-level items (reorderable) each with optional dropdown links. */
export function MenuEditor({ menuKey, title, initial, canWrite }: { menuKey: "main" | "footer"; title: string; initial: MenuItem[]; canWrite: boolean }) {
  const [items, setItems] = useState(initial);
  const [dirty, setDirty] = useState(false);
  const [pending, start] = useTransition();
  const router = useRouter();
  const top = items.filter((i) => !i.parent_key);
  const childrenOf = (k: string) => items.filter((i) => i.parent_key === k);

  const change = (next: MenuItem[]) => {
    setItems(next);
    setDirty(true);
  };
  const patch = (key: string, p: Partial<MenuItem>) => change(items.map((i) => (i.key === key ? { ...i, ...p } : i)));
  const add = (parent: string | null) => change([...items, { key: `new-${Date.now()}`, parent_key: parent, label: "", url: "/", auto_categories: false, open_in_new_tab: false, is_visible: true }]);
  const remove = (key: string) => change(items.filter((i) => i.key !== key && i.parent_key !== key));
  const reorderTop = (ordered: MenuItem[]) => change(ordered.flatMap((t) => [t, ...childrenOf(t.key)]));
  const reorderChildren = (parent: string, ordered: MenuItem[]) => change(top.flatMap((t) => [t, ...(t.key === parent ? ordered : childrenOf(t.key))]));
  const invalid = items.filter((i) => !i.label.trim() || !isSafeLink(i.url));

  const row = (i: MenuItem, nested: boolean) => (
    <div className="grid gap-2 sm:grid-cols-[1fr_1.3fr_auto] sm:items-center">
      <div className="flex items-center gap-2">
        {nested && <CornerDownRight className="h-4 w-4 shrink-0 text-admin-muted" aria-hidden />}
        <input aria-label="Link text" className="admin-input" value={i.label} maxLength={60} placeholder="Label" onChange={(e) => patch(i.key, { label: e.target.value })} />
      </div>
      <input aria-label={`Address for ${i.label || "link"}`} aria-invalid={!isSafeLink(i.url)} className="admin-input font-mono" value={i.url} onChange={(e) => patch(i.key, { url: e.target.value })} />
      <div className="flex flex-wrap items-center gap-3 text-xs">
        <label className="flex items-center gap-1">
          <input type="checkbox" checked={i.is_visible} onChange={(e) => patch(i.key, { is_visible: e.target.checked })} /> Visible
        </label>
        <label className="flex items-center gap-1">
          <input type="checkbox" checked={i.open_in_new_tab} onChange={(e) => patch(i.key, { open_in_new_tab: e.target.checked })} /> New tab
        </label>
        {!nested && menuKey === "main" && (
          <label className="flex items-center gap-1" title="Show top-level categories as a dropdown automatically">
            <input type="checkbox" checked={i.auto_categories} onChange={(e) => patch(i.key, { auto_categories: e.target.checked })} /> Category dropdown
          </label>
        )}
        <button type="button" className="admin-btn-ghost h-7 px-2 text-red-600" aria-label={`Remove ${i.label || "link"}`} onClick={() => remove(i.key)}>
          <X className="h-4 w-4" aria-hidden />
        </button>
      </div>
    </div>
  );

  return (
    <Card
      title={title}
      actions={
        canWrite && (
          <button type="button" className="admin-btn-secondary h-8" onClick={() => add(null)}>
            <Plus className="h-4 w-4" aria-hidden /> Add link
          </button>
        )
      }
    >
      <fieldset disabled={!canWrite} className="space-y-4">
        <SortableList
          label={title}
          items={top}
          getKey={(i) => i.key}
          onChange={reorderTop}
          render={(t) => (
            <div className="space-y-2">
              {row(t, false)}
              {t.auto_categories ? (
                <p className="pl-6 text-xs text-admin-muted">Dropdown lists published top-level categories automatically.</p>
              ) : (
                <>
                  {childrenOf(t.key).length > 0 && (
                    <div className="pl-4">
                      <SortableList label={`${t.label} dropdown`} items={childrenOf(t.key)} getKey={(c) => c.key} onChange={(o) => reorderChildren(t.key, o)} render={(c) => row(c, true)} />
                    </div>
                  )}
                  {menuKey === "main" && canWrite && (
                    <button type="button" className="ml-6 text-xs text-blue-600 hover:underline dark:text-blue-400" onClick={() => add(t.key)}>
                      + Add dropdown link
                    </button>
                  )}
                </>
              )}
            </div>
          )}
        />
        {invalid.length > 0 && <p className="text-xs text-red-600">Every link needs a label and an address starting with /, https://, mailto: or tel:.</p>}
        {canWrite && (
          <button
            type="button"
            className="admin-btn-primary"
            disabled={!dirty || pending || invalid.length > 0}
            onClick={() =>
              start(async () => {
                const r = await saveNavigation(menuKey, items);
                toast.result(r);
                if (r.ok) {
                  setDirty(false);
                  router.refresh();
                }
              })
            }
          >
            Save {title.toLowerCase()}
          </button>
        )}
      </fieldset>
    </Card>
  );
}

const PLATFORMS = ["Instagram", "Facebook", "Pinterest", "YouTube", "TikTok", "LinkedIn", "X", "Etsy", "Other"];

export function SocialLinksEditor({ initial, canWrite }: { initial: SocialLink[]; canWrite: boolean }) {
  const [links, setLinks] = useState(initial);
  const [pending, start] = useTransition();
  return (
    <Card title="Social media links" description="Shown in the footer. Only add profiles that exist.">
      <fieldset disabled={!canWrite} className="space-y-3">
        {links.map((l, i) => (
          <div key={i} className="grid gap-2 sm:grid-cols-[10rem_1fr_auto]">
            <select aria-label="Platform" className="admin-input" value={l.platform} onChange={(e) => setLinks(links.map((x, j) => (j === i ? { ...x, platform: e.target.value } : x)))}>
              {PLATFORMS.map((p) => (
                <option key={p}>{p}</option>
              ))}
            </select>
            <input aria-label={`${l.platform} profile address`} className="admin-input font-mono" placeholder="https://" value={l.url} onChange={(e) => setLinks(links.map((x, j) => (j === i ? { ...x, url: e.target.value } : x)))} />
            <button type="button" className="admin-btn-ghost px-2 text-red-600" aria-label={`Remove ${l.platform}`} onClick={() => setLinks(links.filter((_, j) => j !== i))}>
              <X className="h-4 w-4" aria-hidden />
            </button>
          </div>
        ))}
        {canWrite && (
          <div className="flex gap-2">
            <button type="button" className="admin-btn-secondary" onClick={() => setLinks([...links, { platform: "Instagram", url: "" }])}>
              <Plus className="h-4 w-4" aria-hidden /> Add profile
            </button>
            <button
              type="button"
              className="admin-btn-primary"
              disabled={pending}
              onClick={() =>
                start(async () => {
                  toast.result(await saveSocialLinks(links));
                })
              }
            >
              Save social links
            </button>
          </div>
        )}
      </fieldset>
    </Card>
  );
}
