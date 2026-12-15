"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { ArrowDown, ArrowUp, GripVertical, Loader2 } from "lucide-react";
import { cn } from "@/lib/utils";
import { toast } from "@/components/admin/toast";

type Result = { ok: boolean; message?: string; error?: string };

/**
 * Button that asks for explicit confirmation (native <dialog>) before running a server action.
 * Optional `typeToConfirm` requires typing a word for highly destructive operations.
 */
export function ConfirmButton({
  action,
  children,
  title,
  description,
  confirmLabel = "Confirm",
  tone = "danger",
  className,
  typeToConfirm,
  onDone,
  disabled,
}: {
  action: () => Promise<Result>;
  children: React.ReactNode;
  title: string;
  description?: React.ReactNode;
  confirmLabel?: string;
  tone?: "danger" | "primary";
  className?: string;
  typeToConfirm?: string;
  onDone?: (r: Result) => void;
  disabled?: boolean;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const [pending, start] = useTransition();
  const [typed, setTyped] = useState("");
  const router = useRouter();
  const blocked = typeToConfirm ? typed.trim() !== typeToConfirm : false;

  return (
    <>
      <button type="button" className={className ?? (tone === "danger" ? "admin-btn-danger" : "admin-btn-primary")} onClick={() => ref.current?.showModal()} disabled={disabled}>
        {children}
      </button>
      <dialog ref={ref} className="m-auto w-[min(28rem,calc(100vw-2rem))] rounded-lg border border-admin-border bg-admin-panel p-0 text-admin-text shadow-xl backdrop:bg-black/40" onClose={() => setTyped("")}>
        <div className="p-5">
          <h2 className="text-base font-semibold">{title}</h2>
          {description && <div className="mt-2 text-sm text-admin-muted">{description}</div>}
          {typeToConfirm && (
            <div className="mt-4">
              <label className="admin-label" htmlFor="confirm-typed">
                Type <strong>{typeToConfirm}</strong> to confirm
              </label>
              <input id="confirm-typed" className="admin-input" value={typed} onChange={(e) => setTyped(e.target.value)} autoComplete="off" />
            </div>
          )}
        </div>
        <div className="flex justify-end gap-2 border-t border-admin-border bg-admin-bg/50 px-5 py-3">
          <button type="button" className="admin-btn-secondary" onClick={() => ref.current?.close()} autoFocus>
            Cancel
          </button>
          <button
            type="button"
            disabled={pending || blocked}
            className={tone === "danger" ? "admin-btn-danger" : "admin-btn-primary"}
            onClick={() =>
              start(async () => {
                const r = await action();
                toast.result(r);
                ref.current?.close();
                onDone?.(r);
                router.refresh();
              })
            }
          >
            {pending && <Loader2 className="h-4 w-4 animate-spin" aria-hidden />}
            {confirmLabel}
          </button>
        </div>
      </dialog>
    </>
  );
}

/** Runs an action on click with a pending state and a toast. */
export function ActionButton({ action, children, className, refresh = true }: { action: () => Promise<Result>; children: React.ReactNode; className?: string; refresh?: boolean }) {
  const [pending, start] = useTransition();
  const router = useRouter();
  return (
    <button
      type="button"
      disabled={pending}
      className={className ?? "admin-btn-secondary"}
      onClick={() =>
        start(async () => {
          const r = await action();
          toast.result(r);
          if (refresh) router.refresh();
        })
      }
    >
      {pending && <Loader2 className="h-4 w-4 animate-spin" aria-hidden />}
      {children}
    </button>
  );
}

/** Warns before leaving the page with unsaved changes. */
export function useUnsavedChanges(dirty: boolean) {
  useEffect(() => {
    if (!dirty) return;
    const handler = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = "";
    };
    window.addEventListener("beforeunload", handler);
    // Intercept in-app link clicks too.
    const onClick = (e: MouseEvent) => {
      const a = (e.target as HTMLElement).closest("a");
      if (!a || a.target === "_blank" || a.href.startsWith("javascript")) return;
      if (a.origin === window.location.origin && !window.confirm("You have unsaved changes. Leave this page?")) {
        e.preventDefault();
        e.stopPropagation();
      }
    };
    document.addEventListener("click", onClick, true);
    return () => {
      window.removeEventListener("beforeunload", handler);
      document.removeEventListener("click", onClick, true);
    };
  }, [dirty]);
}

/**
 * Accessible reorderable list: drag-and-drop with the mouse, or the up/down buttons
 * with the keyboard / screen readers.
 */
export function SortableList<T>({
  items,
  getKey,
  onChange,
  render,
  label,
}: {
  items: T[];
  getKey: (item: T) => string;
  onChange: (items: T[]) => void;
  render: (item: T, index: number) => React.ReactNode;
  label: string;
}) {
  const [dragIndex, setDragIndex] = useState<number | null>(null);
  const [overIndex, setOverIndex] = useState<number | null>(null);
  const [announcement, setAnnouncement] = useState("");

  const move = (from: number, to: number) => {
    if (to < 0 || to >= items.length || from === to) return;
    const next = [...items];
    const [moved] = next.splice(from, 1);
    next.splice(to, 0, moved!);
    onChange(next);
    setAnnouncement(`Moved to position ${to + 1} of ${items.length}`);
  };

  return (
    <>
      <ul aria-label={label} className="space-y-2">
        {items.map((item, i) => (
          <li
            key={getKey(item)}
            draggable
            onDragStart={(e) => {
              setDragIndex(i);
              e.dataTransfer.effectAllowed = "move";
            }}
            onDragOver={(e) => {
              e.preventDefault();
              setOverIndex(i);
            }}
            onDragEnd={() => {
              setDragIndex(null);
              setOverIndex(null);
            }}
            onDrop={(e) => {
              e.preventDefault();
              if (dragIndex !== null) move(dragIndex, i);
              setDragIndex(null);
              setOverIndex(null);
            }}
            className={cn(
              "flex items-center gap-2 rounded-md border border-admin-border bg-admin-panel p-2",
              dragIndex === i && "opacity-50",
              overIndex === i && dragIndex !== i && "border-admin-brand",
            )}
          >
            <GripVertical className="h-4 w-4 shrink-0 cursor-grab text-admin-muted" aria-hidden />
            <div className="min-w-0 flex-1">{render(item, i)}</div>
            <div className="flex shrink-0 flex-col">
              <button type="button" className="rounded p-0.5 text-admin-muted hover:bg-admin-hover disabled:opacity-30" onClick={() => move(i, i - 1)} disabled={i === 0} aria-label="Move up">
                <ArrowUp className="h-3.5 w-3.5" aria-hidden />
              </button>
              <button type="button" className="rounded p-0.5 text-admin-muted hover:bg-admin-hover disabled:opacity-30" onClick={() => move(i, i + 1)} disabled={i === items.length - 1} aria-label="Move down">
                <ArrowDown className="h-3.5 w-3.5" aria-hidden />
              </button>
            </div>
          </li>
        ))}
      </ul>
      <p className="sr-only" aria-live="polite">
        {announcement}
      </p>
    </>
  );
}

/** Live Google-style search result preview for SEO fields. */
export function SerpPreview({ title, description, url }: { title: string; description: string; url: string }) {
  return (
    <div className="rounded-md border border-admin-border bg-white p-4 dark:bg-admin-bg">
      <p className="text-xs text-gray-600 dark:text-gray-400">{url}</p>
      <p className="mt-1 truncate text-lg text-[#1a0dab] dark:text-blue-400">{title || "Page title"}</p>
      <p className="mt-1 line-clamp-2 text-sm text-gray-700 dark:text-gray-300">{description || "Add a meta description to control the text shown here."}</p>
      <p className={cn("mt-2 text-xs", title.length > 60 ? "text-amber-600" : "text-admin-muted")}>Title: {title.length}/60</p>
      <p className={cn("text-xs", description.length > 160 ? "text-amber-600" : "text-admin-muted")}>Description: {description.length}/160</p>
    </div>
  );
}
