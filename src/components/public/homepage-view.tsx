import { getCategories, getFeaturedProducts, getMedia, getProductCards } from "@/lib/data/public";
import type { HomepageSection } from "@/lib/types";
import {
  CollectionsSection,
  CraftsmanshipSection,
  CustomForgingSection,
  FeaturedProductsSection,
  HeroSection,
  IntroductionSection,
} from "@/components/public/home-sections";

function mediaIds(sections: HomepageSection[]): string[] {
  const ids: (string | null)[] = [];
  for (const s of sections) {
    if (s.type === "hero") ids.push(s.content.desktop_media_id, s.content.mobile_media_id);
    if (s.type === "introduction" || s.type === "custom_forging") ids.push(s.content.media_id);
    if (s.type === "craftsmanship") ids.push(...s.content.steps.map((st) => st.media_id));
  }
  return ids.filter((v): v is string => Boolean(v));
}

/** Renders homepage sections (published revision on the site, draft sections in staff preview). */
export async function HomepageView({ sections }: { sections: HomepageSection[] }) {
  const featuredSection = sections.find((s) => s.type === "featured_products");
  const [media, categories, featured] = await Promise.all([
    getMedia(mediaIds(sections)),
    getCategories(),
    featuredSection
      ? featuredSection.content.product_ids.length
        ? getProductCards(featuredSection.content.product_ids)
        : getFeaturedProducts(featuredSection.content.limit)
      : Promise.resolve([]),
  ]);
  const hasHero = sections.some((s) => s.type === "hero");

  return (
    <>
      {!hasHero && <h1 className="sr-only">Forged Lore — hand-forged iron products</h1>}
      {sections.map((section) => {
        switch (section.type) {
          case "hero":
            return <HeroSection key={section.id} content={section.content} media={media} />;
          case "collections":
            return <CollectionsSection key={section.id} content={section.content} categories={categories} />;
          case "introduction":
            return <IntroductionSection key={section.id} content={section.content} media={media} />;
          case "featured_products":
            return <FeaturedProductsSection key={section.id} content={section.content} products={featured} />;
          case "craftsmanship":
            return <CraftsmanshipSection key={section.id} content={section.content} media={media} />;
          case "custom_forging":
            return <CustomForgingSection key={section.id} content={section.content} media={media} />;
          default:
            return null;
        }
      })}
    </>
  );
}
