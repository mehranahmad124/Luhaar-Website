import Link from "next/link";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { cn } from "@/lib/utils";

/* Server-safe admin building blocks (shadcn-style, no runtime dependency). */

export function PageHeader({
  title,
  description,
  crumbs = [],
  actions,
}: {
  title: string;
  description?: string;
  crumbs?: { label: string; href?: string }[];
  actions?: React.ReactNode;
}) {
  return (
    <div className="mb-6">
      {crumbs.length > 0 && (
        <nav aria-label="Breadcrumb" className="mb-2 text-xs text-admin-muted">
          <ol className="flex flex-wrap items-center gap-1">
            <li>
              <Link href="/admin" className="hover:text-admin-text hover:underline">
                Admin
              </Link>
            </li>
            {crumbs.map((c, i) => (
              <li key={i} className="flex items-center gap-1">
                <ChevronRight className="h-3 w-3" aria-hidden />
                {c.href ? (
                  <Link href={c.href} className="hover:text-admin-text hover:underline">
                    {c.label}
                  </Link>
                ) : (
                  <span aria-current="page">{c.label}</span>
                )}
              </li>
            ))}
          </ol>
        </nav>
      )}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <h1 className="font-serif text-[1.75rem] leading-tight font-semibold sm:text-[2.1rem]">{title}</h1>
          {description && <p className="mt-1 max-w-2xl text-sm text-admin-muted">{description}</p>}
        </div>
        {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
      </div>
    </div>
  );
}

export function Card({ title, description, actions, children, className }: { title?: string; description?: string; actions?: React.ReactNode; children: React.ReactNode; className?: string }) {
  return (
    <section className={cn("admin-card", className)}>
      {(title || actions) && (
        <div className="flex items-start justify-between gap-3 border-b border-admin-border px-5 py-3.5">
          <div>
            {title && <h2 className="font-serif text-lg leading-snug font-semibold">{title}</h2>}
            {description && <p className="mt-0.5 text-xs text-admin-muted">{description}</p>}
          </div>
          {actions}
        </div>
      )}
      <div className="p-5">{children}</div>
    </section>
  );
}

const BADGE_TONES = {
  gray: "bg-gray-100 text-gray-700 dark:bg-gray-800 dark:text-gray-300",
  green: "bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300",
  amber: "bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300",
  red: "bg-red-100 text-red-800 dark:bg-red-950 dark:text-red-300",
  blue: "bg-blue-100 text-blue-800 dark:bg-blue-950 dark:text-blue-300",
  violet: "bg-violet-100 text-violet-800 dark:bg-violet-950 dark:text-violet-300",
} as const;

export function Badge({ tone = "gray", children }: { tone?: keyof typeof BADGE_TONES; children: React.ReactNode }) {
  return <span className={cn("inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium whitespace-nowrap", BADGE_TONES[tone])}>{children}</span>;
}

export function StatusBadge({ status }: { status: string }) {
  const tone: Record<string, keyof typeof BADGE_TONES> = {
    published: "green",
    draft: "amber",
    archived: "gray",
    new: "blue",
    read: "gray",
    in_progress: "violet",
    replied: "green",
    completed: "green",
    spam: "red",
    sent: "green",
    failed: "red",
    not_configured: "amber",
    pending: "amber",
    skipped: "gray",
    scheduled: "violet",
  };
  return <Badge tone={tone[status] ?? "gray"}>{status.replace(/_/g, " ")}</Badge>;
}

export function EmptyState({ title, description, action }: { title: string; description?: string; action?: React.ReactNode }) {
  return (
    <div className="rounded-lg border border-dashed border-admin-border px-6 py-12 text-center">
      <p className="font-medium">{title}</p>
      {description && <p className="mx-auto mt-1 max-w-md text-sm text-admin-muted">{description}</p>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

export function Notice({ tone = "info", children }: { tone?: "info" | "warning" | "error"; children: React.ReactNode }) {
  const cls = {
    info: "border-admin-brand/25 bg-admin-brand/[0.07] text-admin-text",
    warning: "border-amber-200 bg-amber-50 text-amber-900 dark:border-amber-900 dark:bg-amber-950 dark:text-amber-200",
    error: "border-red-200 bg-red-50 text-red-900 dark:border-red-900 dark:bg-red-950 dark:text-red-200",
  }[tone];
  return <div className={cn("rounded-md border px-4 py-3 text-sm", cls)}>{children}</div>;
}

export function Pager({ page, pageCount, total, hrefFor }: { page: number; pageCount: number; total: number; hrefFor: (page: number) => string }) {
  if (pageCount <= 1) return <p className="mt-4 text-xs text-admin-muted">{total} total</p>;
  return (
    <nav aria-label="Pagination" className="mt-4 flex items-center justify-between text-sm">
      <p className="text-xs text-admin-muted">
        Page {page} of {pageCount} · {total} total
      </p>
      <div className="flex gap-1">
        {page > 1 ? (
          <Link href={hrefFor(page - 1)} className="admin-btn-secondary px-2.5" aria-label="Previous page">
            <ChevronLeft className="h-4 w-4" aria-hidden />
          </Link>
        ) : (
          <span className="admin-btn-secondary pointer-events-none px-2.5 opacity-40">
            <ChevronLeft className="h-4 w-4" aria-hidden />
          </span>
        )}
        {page < pageCount ? (
          <Link href={hrefFor(page + 1)} className="admin-btn-secondary px-2.5" aria-label="Next page">
            <ChevronRight className="h-4 w-4" aria-hidden />
          </Link>
        ) : (
          <span className="admin-btn-secondary pointer-events-none px-2.5 opacity-40">
            <ChevronRight className="h-4 w-4" aria-hidden />
          </span>
        )}
      </div>
    </nav>
  );
}

export function StatCard({ label, value, hint, href }: { label: string; value: React.ReactNode; hint?: string; href?: string }) {
  const body = (
    <>
      <p className="text-xs font-medium text-admin-muted">{label}</p>
      <p className="mt-1.5 text-2xl font-semibold tabular-nums">{value}</p>
      {hint && <p className="mt-1 text-xs text-admin-muted">{hint}</p>}
    </>
  );
  return href ? (
    <Link href={href} className="admin-card block p-4 transition-colors hover:bg-admin-hover">
      {body}
    </Link>
  ) : (
    <div className="admin-card p-4">{body}</div>
  );
}

export function Field({ label, htmlFor, help, error, children, className }: { label: string; htmlFor?: string; help?: string; error?: string; children: React.ReactNode; className?: string }) {
  return (
    <div className={className}>
      <label htmlFor={htmlFor} className="admin-label">
        {label}
      </label>
      {children}
      {error ? (
        <p className="mt-1 text-xs text-red-600" role="alert">
          {error}
        </p>
      ) : help ? (
        <p className="admin-help">{help}</p>
      ) : null}
    </div>
  );
}

/** Builds a URL preserving existing query parameters. */
export function withParams(base: string, current: Record<string, string | undefined>, changes: Record<string, string | number | undefined | null>): string {
  const sp = new URLSearchParams();
  for (const [k, v] of Object.entries({ ...current, ...changes })) if (v !== undefined && v !== null && v !== "") sp.set(k, String(v));
  const s = sp.toString();
  return s ? `${base}?${s}` : base;
}
