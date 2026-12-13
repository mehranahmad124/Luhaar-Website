"use client";

import { useRef } from "react";

/**
 * Wraps a GET filter form and submits it when a select changes, so filters apply instantly
 * with JavaScript and still work (via the Apply button) without it.
 */
export function AutoSubmitForm({ children, action, className, label }: { children: React.ReactNode; action: string; className?: string; label: string }) {
  const ref = useRef<HTMLFormElement>(null);
  return (
    <form
      ref={ref}
      action={action}
      method="get"
      role="search"
      aria-label={label}
      className={className}
      onChange={(e) => {
        if ((e.target as HTMLElement).tagName === "SELECT") ref.current?.requestSubmit();
      }}
    >
      {children}
    </form>
  );
}
