import type { Metadata } from "next";
import { cookies } from "next/headers";
import { Toaster } from "@/components/admin/toast";

export const metadata: Metadata = {
  title: { default: "Admin | Forged Lore", template: "%s | Forged Lore Admin" },
  robots: { index: false, follow: false, nocache: true },
};

export default async function AdminRootLayout({ children }: { children: React.ReactNode }) {
  const theme = (await cookies()).get("admin-theme")?.value === "dark" ? "dark" : "light";
  return (
    <div id="admin-root" className={`admin-root min-h-dvh bg-admin-bg font-sans text-admin-text antialiased ${theme === "dark" ? "dark" : ""}`}>
      {children}
      <Toaster />
    </div>
  );
}
