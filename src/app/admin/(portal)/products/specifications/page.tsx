import { requirePermission } from "@/lib/auth/session";
import { categoryOptions, specDefinitions } from "@/lib/admin/queries";
import { PageHeader } from "@/components/admin/ui";
import { SpecFieldManager } from "@/components/admin/spec-fields";

export const metadata = { title: "Specification fields" };

export default async function SpecificationsPage() {
  const session = await requirePermission("products.read");
  const [defs, categories] = await Promise.all([specDefinitions(session.db), categoryOptions(session.db)]);
  return (
    <>
      <PageHeader
        title="Specification fields"
        description="Fields available in the product editor (e.g. blade length, ring size). Limit a field to categories so it only appears where it applies. Filterable fields become catalogue filters."
        crumbs={[{ label: "Products", href: "/admin/products" }, { label: "Specification fields" }]}
      />
      <SpecFieldManager definitions={defs} categories={categories} canWrite={session.can("products.write")} />
    </>
  );
}
