"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Pencil, Plus } from "lucide-react";
import { deleteSpecDefinition, saveSpecDefinition } from "@/lib/admin/actions/products";
import type { CategoryOption, SpecDefinition } from "@/lib/admin/queries";
import { Badge, Card, Field } from "@/components/admin/ui";
import { ConfirmButton } from "@/components/admin/client-ui";
import { toast } from "@/components/admin/toast";

type Draft = Omit<SpecDefinition, "id"> & { id: string | null };
const blank: Draft = { id: null, key: "", label: "", value_type: "text", unit_kind: "none", is_filterable: false, display_order: 100, category_ids: [] };

export function SpecFieldManager({ definitions, categories, canWrite }: { definitions: SpecDefinition[]; categories: CategoryOption[]; canWrite: boolean }) {
  const [editing, setEditing] = useState<Draft | null>(null);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [pending, start] = useTransition();
  const router = useRouter();
  const catName = (id: string) => categories.find((c) => c.id === id)?.name ?? "—";

  const save = () =>
    start(async () => {
      if (!editing) return;
      const { id, ...input } = editing;
      const r = await saveSpecDefinition(id, input);
      toast.result(r);
      if (!r.ok) return setErrors(r.fieldErrors ?? {});
      setEditing(null);
      setErrors({});
      router.refresh();
    });

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1fr)_24rem]">
      <Card
        title={`${definitions.length} fields`}
        actions={
          canWrite && (
            <button type="button" className="admin-btn-primary h-8" onClick={() => setEditing({ ...blank })}>
              <Plus className="h-4 w-4" aria-hidden /> New field
            </button>
          )
        }
      >
        <div className="overflow-x-auto">
          <table className="admin-table">
            <thead>
              <tr>
                <th scope="col">Label</th>
                <th scope="col">Key</th>
                <th scope="col">Type</th>
                <th scope="col">Applies to</th>
                <th scope="col">
                  <span className="sr-only">Actions</span>
                </th>
              </tr>
            </thead>
            <tbody>
              {definitions.map((d) => (
                <tr key={d.id}>
                  <td className="font-medium">
                    {d.label} {d.is_filterable && <Badge tone="blue">filter</Badge>}
                  </td>
                  <td className="font-mono text-xs">{d.key}</td>
                  <td className="text-xs">
                    {d.value_type}
                    {d.unit_kind !== "none" && ` (${d.unit_kind})`}
                  </td>
                  <td className="text-xs">{d.category_ids.length ? d.category_ids.map(catName).join(", ") : "All categories"}</td>
                  <td className="text-right">
                    {canWrite && (
                      <div className="flex justify-end gap-1">
                        <button type="button" className="admin-btn-ghost h-8 px-2" aria-label={`Edit ${d.label}`} onClick={() => setEditing({ ...d })}>
                          <Pencil className="h-4 w-4" aria-hidden />
                        </button>
                        <ConfirmButton className="admin-btn-ghost h-8 px-2 text-red-600" title={`Delete the “${d.label}” field?`} description="Only possible when no product uses it." confirmLabel="Delete" action={() => deleteSpecDefinition(d.id)}>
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
      </Card>

      {editing && (
        <Card title={editing.id ? `Edit “${editing.label}”` : "New field"}>
          <div className="space-y-4">
            <Field label="Label *" htmlFor="sf-label" error={errors.label}>
              <input
                id="sf-label"
                className="admin-input"
                value={editing.label}
                onChange={(e) => setEditing({ ...editing, label: e.target.value, key: editing.id ? editing.key : e.target.value.toLowerCase().replace(/[^a-z0-9]+/g, "_").replace(/^_+|_+$/g, "").replace(/^(\d)/, "f_$1") })}
              />
            </Field>
            <Field label="Key *" htmlFor="sf-key" error={errors.key} help="Used in CSV imports and filter URLs. Changing it breaks saved filter links.">
              <input id="sf-key" className="admin-input font-mono" value={editing.key} onChange={(e) => setEditing({ ...editing, key: e.target.value })} />
            </Field>
            <div className="grid grid-cols-2 gap-3">
              <Field label="Value type" htmlFor="sf-type">
                <select id="sf-type" className="admin-input" value={editing.value_type} onChange={(e) => setEditing({ ...editing, value_type: e.target.value as Draft["value_type"], unit_kind: e.target.value === "text" ? "none" : editing.unit_kind })}>
                  <option value="text">Text</option>
                  <option value="number">Number</option>
                </select>
              </Field>
              <Field label="Unit" htmlFor="sf-unit">
                <select id="sf-unit" className="admin-input" disabled={editing.value_type === "text"} value={editing.unit_kind} onChange={(e) => setEditing({ ...editing, unit_kind: e.target.value as Draft["unit_kind"] })}>
                  <option value="none">None</option>
                  <option value="length">Length (mm / cm / in)</option>
                  <option value="weight">Weight (g / kg)</option>
                </select>
              </Field>
            </div>
            <Field label="Display order" htmlFor="sf-order">
              <input id="sf-order" type="number" className="admin-input" value={editing.display_order} onChange={(e) => setEditing({ ...editing, display_order: Number(e.target.value) })} />
            </Field>
            <label className="flex items-center gap-2 text-sm">
              <input type="checkbox" checked={editing.is_filterable} onChange={(e) => setEditing({ ...editing, is_filterable: e.target.checked })} /> Show as a catalogue filter
            </label>
            <fieldset>
              <legend className="admin-label">Limit to categories (none = all)</legend>
              <div className="max-h-48 space-y-1 overflow-y-auto rounded-md border border-admin-border p-2">
                {categories.map((c) => (
                  <label key={c.id} className="flex items-center gap-2 text-sm" style={{ paddingLeft: c.depth * 12 }}>
                    <input
                      type="checkbox"
                      checked={editing.category_ids.includes(c.id)}
                      onChange={(e) => setEditing({ ...editing, category_ids: e.target.checked ? [...editing.category_ids, c.id] : editing.category_ids.filter((x) => x !== c.id) })}
                    />
                    {c.name}
                  </label>
                ))}
              </div>
            </fieldset>
            <div className="flex justify-end gap-2">
              <button type="button" className="admin-btn-ghost" onClick={() => setEditing(null)}>
                Cancel
              </button>
              <button type="button" className="admin-btn-primary" disabled={pending} onClick={save}>
                Save field
              </button>
            </div>
          </div>
        </Card>
      )}
    </div>
  );
}
