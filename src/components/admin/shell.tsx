"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import {
  BarChart3,
  ChevronsLeft,
  ChevronsRight,
  DatabaseBackup,
  ExternalLink,
  FileText,
  FolderTree,
  History,
  Home,
  Images,
  Inbox,
  LayoutDashboard,
  LayoutTemplate,
  Palette,
  LogOut,
  Menu,
  Moon,
  Package,
  Search,
  Settings,
  Sun,
  UserCog,
  Users,
  X,
  type LucideIcon,
} from "lucide-react";
import { signOut } from "@/lib/admin/actions/auth";
import { cn } from "@/lib/utils";

const ICONS: Record<string, LucideIcon> = {
  LayoutDashboard, LayoutTemplate, Palette, Package, FolderTree, Images, Inbox, Home, FileText, Menu, Search, BarChart3, Users, Settings, History, DatabaseBackup,
};

export interface ShellNavItem {
  href: string;
  label: string;
  icon: string;
  badge?: number;
}

export function AdminShell({ nav, user, children }: { nav: ShellNavItem[]; user: { name: string; email: string; role: string }; children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [dark, setDark] = useState(false);

  useEffect(() => {
    setCollapsed(localStorage.getItem("admin-sidebar") === "collapsed");
    setDark(document.getElementById("admin-root")?.classList.contains("dark") ?? false);
  }, []);
  useEffect(() => setMobileOpen(false), [pathname]);

  const toggleCollapsed = () => {
    setCollapsed((c) => {
      localStorage.setItem("admin-sidebar", c ? "expanded" : "collapsed");
      return !c;
    });
  };
  const toggleTheme = () => {
    const next = !dark;
    setDark(next);
    document.getElementById("admin-root")?.classList.toggle("dark", next);
    document.cookie = `admin-theme=${next ? "dark" : "light"}; path=/admin; max-age=31536000; samesite=lax`;
  };

  const isActive = (href: string) => (href === "/admin" ? pathname === "/admin" : pathname === href || pathname.startsWith(`${href}/`));

  const navList = (compact: boolean) => (
    <ul className="space-y-0.5">
      {nav.map((item) => {
        const Icon = ICONS[item.icon] ?? FileText;
        const active = isActive(item.href);
        return (
          <li key={item.href}>
            <Link
              href={item.href}
              aria-current={active ? "page" : undefined}
              title={compact ? item.label : undefined}
              className={cn(
                "relative flex h-9 items-center gap-3 rounded-md px-2.5 text-sm transition-colors",
                active
                  ? "bg-admin-side-active font-medium text-admin-side-fg before:absolute before:inset-y-1.5 before:-left-2 before:w-[3px] before:rounded-r before:bg-admin-side-mark"
                  : "text-admin-side-muted hover:bg-admin-side-hover hover:text-admin-side-fg",
                compact && "justify-center px-0",
              )}
            >
              <Icon className="h-4 w-4 shrink-0" aria-hidden />
              {!compact && <span className="flex-1 truncate">{item.label}</span>}
              {!compact && item.badge ? <span className="rounded-full bg-admin-side-mark px-1.5 text-[0.68rem] font-semibold text-admin-side">{item.badge}</span> : null}
              {compact && <span className="sr-only">{item.label}</span>}
            </Link>
          </li>
        );
      })}
    </ul>
  );

  return (
    <div className="flex min-h-dvh">
      <a href="#admin-main" className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-50 focus:rounded focus:bg-admin-panel focus:px-3 focus:py-2">
        Skip to content
      </a>
      {/* Desktop sidebar */}
      <aside className={cn("sticky top-0 hidden h-dvh shrink-0 flex-col bg-admin-side text-admin-side-fg transition-[width] duration-200 lg:flex", collapsed ? "w-16" : "w-60")}>
        <div className={cn("flex h-16 items-center border-b border-admin-side-border px-4", collapsed && "justify-center px-0")}>
          <Link href="/admin" className="flex flex-col leading-none whitespace-nowrap">
            <span className="font-serif text-2xl font-semibold tracking-wide">{collapsed ? "C" : "Craftvik"}</span>
            {!collapsed && <span className="mt-1 text-[0.6rem] font-semibold tracking-[0.28em] text-admin-side-muted uppercase">Admin portal</span>}
          </Link>
        </div>
        <nav aria-label="Admin" className="flex-1 overflow-y-auto p-2">
          {navList(collapsed)}
        </nav>
        <div className="border-t border-admin-side-border p-2">
          <button type="button" onClick={toggleCollapsed} className="admin-btn w-full justify-start text-admin-side-muted hover:bg-admin-side-hover hover:text-admin-side-fg" aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}>
            {collapsed ? <ChevronsRight className="mx-auto h-4 w-4" aria-hidden /> : <><ChevronsLeft className="h-4 w-4" aria-hidden /> Collapse</>}
          </button>
        </div>
      </aside>

      {/* Mobile drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-40 lg:hidden" role="dialog" aria-modal="true" aria-label="Admin navigation">
          <button type="button" className="absolute inset-0 bg-black/40" aria-label="Close navigation" onClick={() => setMobileOpen(false)} />
          <div className="absolute inset-y-0 left-0 flex w-72 flex-col bg-admin-side text-admin-side-fg shadow-xl">
            <div className="flex h-16 items-center justify-between border-b border-admin-side-border px-4">
              <span className="flex flex-col leading-none">
                <span className="font-serif text-2xl font-semibold tracking-wide">Craftvik</span>
                <span className="mt-1 text-[0.6rem] font-semibold tracking-[0.28em] text-admin-side-muted uppercase">Admin portal</span>
              </span>
              <button type="button" onClick={() => setMobileOpen(false)} className="admin-btn px-2 text-admin-side-fg hover:bg-admin-side-hover" aria-label="Close navigation">
                <X className="h-4 w-4" aria-hidden />
              </button>
            </div>
            <nav aria-label="Admin mobile" className="flex-1 overflow-y-auto p-2">
              {navList(false)}
            </nav>
          </div>
        </div>
      )}

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex h-16 items-center gap-3 border-b border-admin-border bg-admin-panel/95 px-4 backdrop-blur sm:px-6">
          <button type="button" className="admin-btn-ghost px-2 lg:hidden" onClick={() => setMobileOpen(true)} aria-label="Open navigation">
            <Menu className="h-4 w-4" aria-hidden />
          </button>
          <form
            role="search"
            className="relative max-w-md flex-1"
            onSubmit={(e) => {
              e.preventDefault();
              const q = new FormData(e.currentTarget).get("q")?.toString().trim();
              if (q) router.push(`/admin/search?q=${encodeURIComponent(q)}`);
            }}
          >
            <label htmlFor="admin-global-search" className="sr-only">
              Search products, inquiries, pages and media
            </label>
            <Search className="pointer-events-none absolute top-1/2 left-2.5 h-4 w-4 -translate-y-1/2 text-admin-muted" aria-hidden />
            <input id="admin-global-search" name="q" type="search" placeholder="Search everything…" className="admin-input pl-8" />
          </form>
          <div className="ml-auto flex items-center gap-1">
            <Link href="/" target="_blank" className="admin-btn-ghost hidden px-2.5 sm:inline-flex" title="View website">
              <ExternalLink className="h-4 w-4" aria-hidden />
              <span className="hidden md:inline">View site</span>
            </Link>
            <button type="button" onClick={toggleTheme} className="admin-btn-ghost px-2.5" aria-label={dark ? "Switch to light mode" : "Switch to dark mode"}>
              {dark ? <Sun className="h-4 w-4" aria-hidden /> : <Moon className="h-4 w-4" aria-hidden />}
            </button>
            <details className="relative">
              <summary className="admin-btn-ghost cursor-pointer list-none px-2.5" aria-label="Account menu">
                <span className="grid h-7 w-7 place-items-center rounded-full bg-admin-accent text-xs font-semibold text-admin-accent-fg">
                  {(user.name || user.email).slice(0, 1).toUpperCase()}
                </span>
              </summary>
              <div className="absolute right-0 mt-2 w-64 rounded-lg border border-admin-border bg-admin-panel p-2 shadow-lg">
                <div className="border-b border-admin-border px-2 pt-1 pb-2">
                  <p className="truncate text-sm font-medium">{user.name || user.email}</p>
                  <p className="truncate text-xs text-admin-muted">{user.email}</p>
                  <p className="mt-1 text-xs text-admin-muted">{user.role}</p>
                </div>
                <Link href="/admin/account" className="admin-btn-ghost mt-1 w-full justify-start">
                  <UserCog className="h-4 w-4" aria-hidden /> Account & security
                </Link>
                <form action={signOut}>
                  <button type="submit" className="admin-btn-ghost w-full justify-start text-red-600">
                    <LogOut className="h-4 w-4" aria-hidden /> Sign out
                  </button>
                </form>
              </div>
            </details>
          </div>
        </header>
        <main id="admin-main" className="min-w-0 flex-1 p-4 sm:p-6 lg:p-8">
          {children}
        </main>
      </div>
    </div>
  );
}
