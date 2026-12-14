"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { Menu, X } from "lucide-react";
import type { NavItem } from "@/lib/types";

export function MobileMenu({ items }: { items: NavItem[] }) {
  const [open, setOpen] = useState(false);
  const pathname = usePathname();
  const dialogRef = useRef<HTMLDialogElement>(null);

  useEffect(() => setOpen(false), [pathname]);
  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  }, [open]);

  return (
    <div className="lg:hidden">
      <button
        type="button"
        className="grid h-11 w-11 place-items-center rounded-full text-charcoal hover:bg-sandstone/60"
        aria-label="Open menu"
        aria-haspopup="dialog"
        aria-expanded={open}
        onClick={() => setOpen(true)}
      >
        <Menu className="h-5 w-5" aria-hidden />
      </button>
      {/* Native <dialog> gives focus trapping, Escape-to-close and inert background for free. */}
      <dialog
        ref={dialogRef}
        onClose={() => setOpen(false)}
        aria-label="Site menu"
        className="m-0 ml-auto h-dvh max-h-none w-[min(24rem,100vw)] max-w-none bg-parchment p-0 text-charcoal backdrop:bg-charcoal/40"
      >
        <div className="flex h-[4.5rem] items-center justify-between border-b border-line px-5">
          <span className="font-serif text-xl">Menu</span>
          <button type="button" className="grid h-11 w-11 place-items-center" aria-label="Close menu" onClick={() => setOpen(false)}>
            <X className="h-5 w-5" aria-hidden />
          </button>
        </div>
        {/* Close on any link tap: a link to the current page doesn't change the pathname, so the effect above wouldn't close it. */}
        <nav
          aria-label="Mobile"
          className="overflow-y-auto px-5 py-4"
          onClick={(e) => (e.target as HTMLElement).closest("a") && setOpen(false)}
        >
          <ul className="divide-y divide-line">
            {items.map((item) => (
              <li key={item.id} className="py-1">
                <Link
                  href={item.url}
                  aria-current={pathname === item.url ? "page" : undefined}
                  className="flex min-h-12 items-center font-serif text-[1.4rem] aria-[current=page]:text-bronze-strong"
                >
                  {item.label}
                </Link>
                {item.children.length > 0 && (
                  <ul className="mb-3 grid grid-cols-1 gap-0.5 pl-1">
                    {item.children.map((child) => (
                      <li key={child.id}>
                        <Link href={child.url} className="flex min-h-10 items-center text-[0.95rem] text-stone hover:text-charcoal">
                          {child.label}
                        </Link>
                      </li>
                    ))}
                  </ul>
                )}
              </li>
            ))}
          </ul>
          <Link href="/contact" className="btn-primary mt-6 w-full">
            Send an Inquiry
          </Link>
        </nav>
      </dialog>
    </div>
  );
}
