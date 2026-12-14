"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import Papa from "papaparse";
import { Download, FileUp, Loader2 } from "lucide-react";
import { commitProductImport, previewProductImport, type ImportPreviewRow } from "@/lib/admin/actions/products";
import { Badge, Card, Notice } from "@/components/admin/ui";
import { toast } from "@/components/admin/toast";

const BASE_COLUMNS = ["sku", "name", "slug", "category_slug", "short_description", "description", "care_instructions", "status", "tags", "is_featured", "is_new_arrival"];
const MAX_FILE = 5 * 1024 * 1024;

export function ProductImporter({ specKeys, canPublish }: { specKeys: string[]; canPublish: boolean }) {
  const [rows, setRows] = useState<Record<string, string>[] | null>(null);
  const [fileName, setFileName] = useState("");
  const [preview, setPreview] = useState<ImportPreviewRow[] | null>(null);
  const [result, setResult] = useState<string | null>(null);
  const [pending, start] = useTransition();

  const template = () => {
    const header = [...BASE_COLUMNS, ...specKeys];
    const csv = Papa.unparse({ fields: header, data: [] });
    const url = URL.createObjectURL(new Blob(["﻿" + csv + "\n"], { type: "text/csv" }));
    const a = Object.assign(document.createElement("a"), { href: url, download: "forged-lore-product-template.csv" });
    a.click();
    URL.revokeObjectURL(url);
  };

  const onFile = (file: File | undefined) => {
    setPreview(null);
    setResult(null);
    if (!file) return;
    if (file.size > MAX_FILE) return toast.error("CSV files must be 5 MB or smaller.");
    setFileName(file.name);
    Papa.parse<Record<string, string>>(file, {
      header: true,
      skipEmptyLines: "greedy",
      transformHeader: (h) => h.trim().toLowerCase(),
      complete: (res) => {
        if (res.errors.length) toast.error(`Could not read some rows: ${res.errors[0]!.message}`);
        setRows(res.data);
        start(async () => {
          const r = await previewProductImport(res.data);
          if (r.ok) setPreview(r.data ?? []);
          else toast.error(r.error);
        });
      },
    });
  };

  const commit = () =>
    start(async () => {
      if (!rows) return;
      const r = await commitProductImport(rows);
      toast.result(r);
      if (r.ok) {
        setResult(r.message ?? "Import finished");
        setPreview(null);
        setRows(null);
      }
    });

  const errorCount = preview?.filter((p) => p.action === "error").length ?? 0;

  return (
    <div className="space-y-6">
      <Card title="1. Prepare your file">
        <ul className="list-disc space-y-1 pl-5 text-sm text-admin-muted">
          <li>
            Required columns: <code>sku</code>, <code>name</code>. Optional: {BASE_COLUMNS.slice(2).map((c) => <code key={c} className="mr-1 inline-block">{c}</code>)}
          </li>
          <li>
            Specification columns use the field key: {specKeys.map((k) => <code key={k} className="mr-1 inline-block">{k}</code>)}. Numbers may include a unit, e.g. <code>12 cm</code>.
          </li>
          <li>Separate multiple tags with a semicolon. Use “yes” or “no” for featured / new arrival.</li>
          {!canPublish && <li>Your role can import drafts only — leave the status column empty or set it to “draft”.</li>}
        </ul>
        <button type="button" className="admin-btn-secondary mt-4" onClick={template}>
          <Download className="h-4 w-4" aria-hidden /> Download template
        </button>
      </Card>

      <Card title="2. Upload and review">
        <label className="flex cursor-pointer flex-col items-center justify-center gap-2 rounded-lg border-2 border-dashed border-admin-border p-8 text-sm text-admin-muted hover:bg-admin-hover">
          <FileUp className="h-6 w-6" aria-hidden />
          <span>{fileName || "Choose a .csv file"}</span>
          <input type="file" accept=".csv,text/csv" className="sr-only" onChange={(e) => onFile(e.target.files?.[0])} />
        </label>
        {pending && (
          <p className="mt-3 flex items-center gap-2 text-sm" role="status">
            <Loader2 className="h-4 w-4 animate-spin" aria-hidden /> Working…
          </p>
        )}
        {result && (
          <div className="mt-4">
            <Notice tone="info">
              {result}. <Link href="/admin/products" className="underline">Back to products</Link>
            </Notice>
          </div>
        )}
        {preview && (
          <div className="mt-4 space-y-3">
            <p className="text-sm">
              {preview.length} row(s): {preview.filter((p) => p.action === "create").length} new, {preview.filter((p) => p.action === "update").length} updates,{" "}
              <span className={errorCount ? "font-semibold text-red-600" : ""}>{errorCount} with errors</span>.
            </p>
            <div className="max-h-[28rem] overflow-auto rounded-md border border-admin-border">
              <table className="admin-table">
                <thead className="sticky top-0 bg-admin-panel">
                  <tr>
                    <th scope="col">Line</th>
                    <th scope="col">Reference</th>
                    <th scope="col">Name</th>
                    <th scope="col">Result</th>
                  </tr>
                </thead>
                <tbody>
                  {preview.map((p) => (
                    <tr key={p.line}>
                      <td>{p.line}</td>
                      <td className="font-mono text-xs">{p.sku || "—"}</td>
                      <td>{p.name || "—"}</td>
                      <td>
                        {p.action === "error" ? (
                          <span className="text-xs text-red-600">{p.errors.join("; ")}</span>
                        ) : (
                          <Badge tone={p.action === "create" ? "green" : "blue"}>{p.action === "create" ? "New" : "Update"}</Badge>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <button type="button" className="admin-btn-primary" disabled={pending || errorCount > 0 || preview.length === 0} onClick={commit}>
              Import {preview.length} product(s)
            </button>
            {errorCount > 0 && <p className="admin-help">Fix the errors in your spreadsheet and upload it again.</p>}
          </div>
        )}
      </Card>
    </div>
  );
}
