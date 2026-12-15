"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useId, useRef, useState } from "react";
import { ChevronDown } from "lucide-react";
import type { NavItem } from "@/lib/types";
import { cn } from "@/lib/utils";

function isActive(pathname: string, url: string) {
  if (url === "/") return pathname === "/";
  return pathname === url || pathname.startsWith(`${url}/`);
}

export function DesktopNav({ items }: { items: NavItem[] }) {
  const pathname = usePathname();
  return (
    <nav aria-label="Main" className="hidden lg:block">
      <ul className="flex items-center gap-0.5 xl:gap-1">
        {items.map((item) =>
          item.children.length > 0 ? (
            <Dropdown key={item.id} item={item} active={isActive(pathname, item.url)} pathname={pathname} />
          ) : (
            <li key={item.id}>
              <NavLink item={item} active={isActive(pathname, item.url)} />
            </li>
          ),
        )}
      </ul>
    </nav>
  );
}

function NavLink({ item, active }: { item: NavItem; active: boolean }) {
  return (
    <Link
      href={item.url}
      target={item.openInNewTab ? "_blank" : undefined}
      rel={item.openInNewTab ? "noopener noreferrer" : undefined}
      aria-current={active ? "page" : undefined}
      className={cn(
        "relative inline-flex h-10 items-center px-2 text-[0.875rem] xl:px-3 xl:text-[0.9rem] whitespace-nowrap tracking-[0.01em] text-iron transition-colors hover:text-charcoal",
        "after:absolute after:inset-x-3 after:bottom-1.5 after:h-px after:origin-left after:scale-x-0 after:bg-bronze after:transition-transform after:duration-300",
        "hover:after:scale-x-100",
        active && "text-charcoal after:scale-x-100",
      )}
    >
      {item.label}
    </Link>
  );
}

function Dropdown({ item, active, pathname }: { item: NavItem; active: boolean; pathname: string }) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLLIElement>(null);
  // Pointer type of the press on the chevron, so its click can tell a mouse (menu already open on hover) from touch or keyboard.
  const pressPointer = useRef<string | null>(null);
  const menuId = useId();

  useEffect(() => setOpen(false), [pathname]);
  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => !ref.current?.contains(e.target as Node) && setOpen(false);
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setOpen(false);
        ref.current?.querySelector<HTMLButtonElement>("button")?.focus();
      }
    };
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  return (
    <li
      ref={ref}
      className="relative flex items-center"
      onPointerEnter={(e) => e.pointerType === "mouse" && setOpen(true)}
      onPointerLeave={(e) => e.pointerType === "mouse" && setOpen(false)}
      onBlur={(e) => !ref.current?.contains(e.relatedTarget as Node) && setOpen(false)}
    >
      <NavLink item={item} active={active} />
      <button
        type="button"
        className="relative z-10 -ml-1 grid h-10 w-7 place-items-center text-iron hover:text-charcoal"
        aria-expanded={open}
        aria-controls={menuId}
        aria-label={`${item.label} menu`}
        onPointerDown={(e) => {
          pressPointer.current = e.pointerType;
        }}
        onClick={() => {
          // Hovering with a mouse has already opened the menu; toggling here would close it under the cursor.
          const mouse = pressPointer.current === "mouse";
          pressPointer.current = null;
          setOpen((v) => (mouse ? true : !v));
        }}
      >
        <ChevronDown className={cn("h-3.5 w-3.5 transition-transform duration-200", open && "rotate-180")} aria-hidden />
      </button>
      <div
        id={menuId}
        hidden={!open}
        className="absolute top-full left-1/2 w-[min(36rem,80vw)] -translate-x-1/2 pt-2"
      >
        <ul className="grid grid-cols-2 gap-x-6 border border-line bg-soft-white p-5 shadow-[var(--shadow-lift)]">
          {item.children.map((child) => (
            <li key={child.id}>
              <Link
                href={child.url}
                aria-current={pathname === child.url ? "page" : undefined}
                className="block py-2 text-[0.92rem] text-iron transition-colors hover:text-bronze-strong aria-[current=page]:text-bronze-strong"
              >
                {child.label}
              </Link>
            </li>
          ))}
          <li className="col-span-2 mt-3 border-t border-line pt-3">
            <Link href={item.url} className="text-sm font-medium text-charcoal link-underline">
              View all {item.label.toLowerCase()}
            </Link>
          </li>
        </ul>
      </div>
    </li>
  );
}
