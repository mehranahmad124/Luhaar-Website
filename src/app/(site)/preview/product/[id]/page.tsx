import { notFound } from "next/navigation";
import { requirePermission } from "@/lib/auth/session";
import { getSettings } from "@/lib/data/public";
import { loadProductDetail } from "@/lib/data/source-supabase";
import { ProductDetailView } from "@/components/public/product-detail-view";

export default async function ProductPreview({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/.test(id)) notFound();
  const session = await requirePermission("products.read");
  const [product, settings] = await Promise.all([loadProductDetail(session.db, "id", id), getSettings()]);
  if (!product) notFound();
  return <ProductDetailView product={product} settings={settings} related={[]} isPreview />;
}
