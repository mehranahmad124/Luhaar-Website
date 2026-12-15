/** Permission keys — mirrors the `permissions` table seeded by the security migration. */
export const PERMISSIONS = [
  "dashboard.read",
  "products.read",
  "products.write",
  "products.publish",
  "products.delete",
  "categories.read",
  "categories.write",
  "categories.delete",
  "media.read",
  "media.write",
  "media.delete",
  "inquiries.read",
  "inquiries.write",
  "inquiries.delete",
  "inquiries.export",
  "homepage.read",
  "homepage.write",
  "pages.read",
  "pages.write",
  "pages.delete",
  "navigation.read",
  "navigation.write",
  "seo.read",
  "seo.write",
  "analytics.read",
  "users.manage",
  "settings.read",
  "settings.write",
  "audit.read",
  "backup.manage",
] as const;

export type Permission = (typeof PERMISSIONS)[number];
export type RoleKey = "super_admin" | "content_manager" | "inquiry_manager" | "viewer";

export const ROLE_LABELS: Record<RoleKey, string> = {
  super_admin: "Super Administrator",
  content_manager: "Content Manager",
  inquiry_manager: "Inquiry Manager",
  viewer: "Viewer",
};

/** Admin navigation, each entry gated by the permission needed to open it. */
export const ADMIN_NAV: { href: string; label: string; permission: Permission; icon: string }[] = [
  { href: "/admin", label: "Dashboard", permission: "dashboard.read", icon: "LayoutDashboard" },
  { href: "/admin/products", label: "Products", permission: "products.read", icon: "Package" },
  { href: "/admin/categories", label: "Categories", permission: "categories.read", icon: "FolderTree" },
  { href: "/admin/media", label: "Media Library", permission: "media.read", icon: "Images" },
  { href: "/admin/inquiries", label: "Customer Inquiries", permission: "inquiries.read", icon: "Inbox" },
  { href: "/admin/homepage", label: "Homepage", permission: "homepage.read", icon: "Home" },
  { href: "/admin/layout", label: "Layout", permission: "settings.read", icon: "LayoutTemplate" },
  { href: "/admin/theme", label: "Color Theme", permission: "settings.read", icon: "Palette" },
  { href: "/admin/pages", label: "Website Pages", permission: "pages.read", icon: "FileText" },
  { href: "/admin/navigation", label: "Navigation Menus", permission: "navigation.read", icon: "Menu" },
  { href: "/admin/seo", label: "SEO Manager", permission: "seo.read", icon: "Search" },
  { href: "/admin/analytics", label: "Analytics", permission: "analytics.read", icon: "BarChart3" },
  { href: "/admin/users", label: "Users & Permissions", permission: "users.manage", icon: "Users" },
  { href: "/admin/settings", label: "Website Settings", permission: "settings.read", icon: "Settings" },
  { href: "/admin/activity", label: "Activity Logs", permission: "audit.read", icon: "History" },
  { href: "/admin/backup", label: "Backup & Recovery", permission: "backup.manage", icon: "DatabaseBackup" },
];
