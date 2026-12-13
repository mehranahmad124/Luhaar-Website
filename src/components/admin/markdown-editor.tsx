"use client";

import { useId, useRef, useState } from "react";
import { Bold, Heading2, Heading3, Italic, Link2, List, ListOrdered, Quote } from "lucide-react";
import { previewMarkdown } from "@/lib/admin/actions/media";
import { cn } from "@/lib/utils";

/**
 * Accessible rich-text editor storing Markdown. Toolbar buttons insert formatting,
 * "Preview" renders exactly what the public site will show (same server-side sanitiser).
 */
export function MarkdownEditor({
  label,
  value,
  onChange,
  rows = 10,
  help,
  error,
  id: idProp,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  rows?: number;
  help?: string;
  error?: string;
  id?: string;
}) {
  const autoId = useId();
  const id = idProp ?? autoId;
  const ref = useRef<HTMLTextAreaElement>(null);
  const [tab, setTab] = useState<"write" | "preview">("write");
  const [html, setHtml] = useState("");

  const wrap = (before: string, after = before, placeholder = "text") => {
    const el = ref.current;
    if (!el) return;
    const { selectionStart: s, selectionEnd: e } = el;
    const selected = value.slice(s, e) || placeholder;
    const next = value.slice(0, s) + before + selected + after + value.slice(e);
    onChange(next);
    requestAnimationFrame(() => {
      el.focus();
      el.setSelectionRange(s + before.length, s + before.length + selected.length);
    });
  };
  const prefixLines = (prefix: (i: number) => string) => {
    const el = ref.current;
    if (!el) return;
    const s = value.lastIndexOf("\n", el.selectionStart - 1) + 1;
    const e = el.selectionEnd;
    const block = value.slice(s, e) || "List item";
    const next = value.slice(0, s) + block.split("\n").map((l, i) => prefix(i) + l).join("\n") + value.slice(e);
    onChange(next);
    requestAnimationFrame(() => el.focus());
  };

  const tools = [
    { label: "Bold", icon: Bold, run: () => wrap("**") },
    { label: "Italic", icon: Italic, run: () => wrap("*") },
    { label: "Heading", icon: Heading2, run: () => prefixLines(() => "## ") },
    { label: "Subheading", icon: Heading3, run: () => prefixLines(() => "### ") },
    { label: "Bulleted list", icon: List, run: () => prefixLines(() => "- ") },
    { label: "Numbered list", icon: ListOrdered, run: () => prefixLines((i) => `${i + 1}. `) },
    { label: "Quote", icon: Quote, run: () => prefixLines(() => "> ") },
    {
      label: "Link",
      icon: Link2,
      run: () => {
        const url = window.prompt("Link address (https://… or /page)");
        if (url) wrap("[", `](${url})`, "link text");
      },
    },
  ];

  return (
    <div>
      <div className="mb-1 flex items-end justify-between">
        <label htmlFor={id} className="admin-label mb-0">
          {label}
        </label>
        <div role="tablist" aria-label={`${label} mode`} className="flex gap-1 text-xs">
          {(["write", "preview"] as const).map((t) => (
            <button
              key={t}
              type="button"
              role="tab"
              aria-selected={tab === t}
              className={cn("rounded px-2 py-1 capitalize", tab === t ? "bg-admin-hover font-medium" : "text-admin-muted hover:text-admin-text")}
              onClick={async () => {
                setTab(t);
                if (t === "preview") setHtml(await previewMarkdown(value));
              }}
            >
              {t}
            </button>
          ))}
        </div>
      </div>
      <div className={cn("overflow-hidden rounded-md border", error ? "border-red-500" : "border-admin-border")}>
        {tab === "write" ? (
          <>
            <div role="toolbar" aria-label="Formatting" className="flex flex-wrap gap-0.5 border-b border-admin-border bg-admin-bg/60 p-1">
              {tools.map((t) => (
                <button key={t.label} type="button" onClick={t.run} title={t.label} aria-label={t.label} className="rounded p-1.5 text-admin-muted hover:bg-admin-hover hover:text-admin-text">
                  <t.icon className="h-4 w-4" aria-hidden />
                </button>
              ))}
            </div>
            <textarea
              ref={ref}
              id={id}
              rows={rows}
              value={value}
              onChange={(e) => onChange(e.target.value)}
              aria-invalid={error ? true : undefined}
              className="block w-full resize-y border-0 bg-admin-panel px-3 py-2 font-mono text-[0.85rem] leading-relaxed text-admin-text focus:ring-0 focus:outline-none"
            />
          </>
        ) : (
          <div className="admin-prose min-h-32 bg-admin-panel px-4 py-3 text-sm" dangerouslySetInnerHTML={{ __html: html || "<p><em>Nothing to preview.</em></p>" }} />
        )}
      </div>
      {error ? <p className="mt-1 text-xs text-red-600">{error}</p> : help ? <p className="admin-help">{help}</p> : <p className="admin-help">Formatting: **bold**, *italic*, ## heading, - list, [link](https://…)</p>}
    </div>
  );
}
