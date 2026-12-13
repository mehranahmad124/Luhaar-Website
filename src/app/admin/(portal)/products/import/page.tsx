import { requirePermission } from "@/lib/auth/session";
import { specDefinitions } from "@/lib/admin/queries";
import { PageHeader } from "@/components/admin/ui";
import { ProductImporter } from "@/components/admin/product-import";

export const metadata = { title: "Import products" };

export default async function ImportPage() {
  const session = await requirePermission("products.write");
  const defs = await specDefinitions(session.db);
  return (
    <>
      <PageHeader
        title="Import products from CSV"
        description="Upload a spreadsheet saved as CSV (UTF-8). Rows are matched by reference (SKU): existing products are updated, new references are created. Nothing is saved until you review the preview and confirm. Images are added afterwards in the product editor."
        crumbs={[{ label: "Products", href: "/admin/products" }, { label: "Import" }]}
      />
      <ProductImporter specKeys={defs.map((d) => d.key)} canPublish={session.can("products.publish")} />
    </>
  );
}
