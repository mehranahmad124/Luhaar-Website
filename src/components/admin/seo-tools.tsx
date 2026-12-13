"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Plus } from "lucide-react";
import { deleteRedirect, saveRedirect, saveSettings } from "@/lib/admin/actions/settings";
import type { SeoSettings } from "@/lib/types";
import { formatDate } from "@/lib/utils";
import { Badge, Card, Field } from "@/components/admin/ui";
import { ConfirmButton } from "@/components/admin/client-ui";
import { toast } from "@/components/admin/toast";

export function SeoSettingsForm({ initial, canWrite }: { initial: SeoSettings; canWrite: boolean }) {
  const [v, setV] = useState(initial);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [pending, start] = useTransition();
  return (
    <Card title="Global SEO settings">
      <form
        onSubmit={(e) => {
          e.preventDefault();
          start(async () => {
            const r = await saveSettings("seo", v);
            toast.result(r);
            setErrors(r.ok ? {} : (r.fieldErrors ?? {}));
          });
        }}
      >
        <fieldset disabled={!canWrite} className="space-y-4">
          <Field label="Homepage title" htmlFor="seo-dt" error={errors.default_title}>
            <input id="seo-dt" className="admin-input" maxLength={90} value={v.default_title} onChange={(e) => setV({ ...v, default_title: e.target.value })} />
          </Field>
          <Field label="Title template" htmlFor="seo-tt" error={errors.title_template} help="%s is replaced by each page's title, e.g. “%s | Forged Lore”">
            <input id="seo-tt" className="admin-input font-mono" value={v.title_template} onChange={(e) => setV({ ...v, title_template: e.target.value })} />
          </Field>
          <Field label="Default meta description" htmlFor="seo-dd" error={errors.default_description} help={`${v.default_description.length}/170`}>
            <textarea id="seo-dd" rows={3} maxLength={170} className="admin-textarea" value={v.default_description} onChange={(e) => setV({ ...v, default_description: e.target.value })} />
          </Field>
          <Field label="Google Search Console verification code" htmlFor="seo-gsv" error={errors.google_site_verification} help="Only the content value of the meta tag Google gives you (HTML tag method).">
            <input id="seo-gsv" className="admin-input font-mono" value={v.google_site_verification} onChange={(e) => setV({ ...v, google_site_verification: e.target.value })} />
          </Field>
          <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" checked={v.auto_redirect_on_slug_change} onChange={(e) => setV({ ...v, auto_redirect_on_slug_change: e.target.checked })} /> Create a 301 redirect automatically when a published URL changes
          </label>
          <button type="submit" className="admin-btn-primary" disabled={pending}>
            Save SEO settings
          </button>
        </fieldset>
      </form>
    </Card>
  );
}

type Redirect = { id: string; source_path: string; destination_path: string; status_code: number; is_active: boolean; hits: number; created_at: string };

export function RedirectManager({ redirects, canWrite }: { redirects: Redirect[]; canWrite: boolean }) {
  const blank = { id: null as string | null, source_path: "", destination_path: "", status_code: 301, is_active: true };
  const [edit, setEdit] = useState<typeof blank | null>(null);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [pending, start] = useTransition();
  const router = useRouter();

  return (
    <Card
      title={`Redirects (${redirects.length})`}
      description="Send visitors and search engines from an old address to a new one. Loops are blocked automatically."
      actions={
        canWrite && (
          <button type="button" className="admin-btn-secondary h-8" onClick={() => setEdit({ ...blank })}>
            <Plus className="h-4 w-4" aria-hidden /> Add redirect
          </button>
        )
      }
    >
      {edit && (
        <form
          className="mb-4 grid gap-3 rounded-md border border-admin-border p-3 md:grid-cols-[1fr_1fr_8rem_auto]"
          onSubmit={(e) => {
            e.preventDefault();
            start(async () => {
              const { id, ...input } = edit;
              const r = await saveRedirect(id, input);
              toast.result(r);
              if (!r.ok) return setErrors(r.fieldErrors ?? {});
              setEdit(null);
              setErrors({});
              router.refresh();
            });
          }}
        >
          <Field label="From (old path)" htmlFor="r-src" error={errors.source_path}>
            <input id="r-src" className="admin-input font-mono" placeholder="/old-page" value={edit.source_path} onChange={(e) => setEdit({ ...edit, source_path: e.target.value })} />
          </Field>
          <Field label="To" htmlFor="r-dst" error={errors.destination_path}>
            <input id="r-dst" className="admin-input font-mono" placeholder="/new-page" value={edit.destination_path} onChange={(e) => setEdit({ ...edit, destination_path: e.target.value })} />
          </Field>
          <Field label="Type" htmlFor="r-code">
            <select id="r-code" className="admin-input" value={edit.status_code} onChange={(e) => setEdit({ ...edit, status_code: Number(e.target.value) })}>
              <option value={301}>301 permanent</option>
              <option value={302}>302 temporary</option>
              <option value={308}>308 permanent</option>
              <option value={307}>307 temporary</option>
            </select>
          </Field>
          <div className="flex items-end gap-2">
            <label className="flex h-9 items-center gap-1.5 text-xs">
              <input type="checkbox" checked={edit.is_active} onChange={(e) => setEdit({ ...edit, is_active: e.target.checked })} /> Active
            </label>
            <button type="submit" className="admin-btn-primary" disabled={pending}>
              Save
            </button>
            <button type="button" className="admin-btn-ghost" onClick={() => setEdit(null)}>
              Cancel
            </button>
          </div>
        </form>
      )}
      {redirects.length === 0 ? (
        <p className="text-sm text-admin-muted">No redirects yet. They are created automatically when you change the address of published content.</p>
      ) : (
        <div className="overflow-x-auto">
          <table className="admin-table">
            <thead>
              <tr>
                <th scope="col">From</th>
                <th scope="col">To</th>
                <th scope="col">Type</th>
                <th scope="col">Created</th>
                <th scope="col">
                  <span className="sr-only">Actions</span>
                </th>
              </tr>
            </thead>
            <tbody>
              {redirects.map((r) => (
                <tr key={r.id}>
                  <td className="font-mono text-xs">{r.source_path}</td>
                  <td className="font-mono text-xs">{r.destination_path}</td>
                  <td>
                    {r.status_code} {!r.is_active && <Badge>inactive</Badge>}
                  </td>
                  <td className="text-xs text-admin-muted">{formatDate(r.created_at)}</td>
                  <td className="text-right">
                    {canWrite && (
                      <div className="flex justify-end gap-1">
                        <button type="button" className="admin-btn-ghost h-8" onClick={() => setEdit({ id: r.id, source_path: r.source_path, destination_path: r.destination_path, status_code: r.status_code, is_active: r.is_active })}>
                          Edit
                        </button>
                        <ConfirmButton className="admin-btn-ghost h-8 text-red-600" title={`Delete the redirect from ${r.source_path}?`} description="Visitors using the old address will see a “page not found” message." confirmLabel="Delete" action={() => deleteRedirect(r.id)}>
                          Delete
                        </ConfirmButton>
                      </div>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </Card>
  );
}
