import { getCategories, getFeaturedProducts, getMedia, getProductCards, getSettings, searchProducts } from "@/lib/data/public";
import { designFor, type HomepageDesigns } from "@/lib/homepage-designs";
import type { HomepageSection } from "@/lib/types";
import {
  CollectionsSection,
  CraftsmanshipSection,
  CtaBannerSection,
  CustomForgingSection,
  FeaturedProductsSection,
  HeroSection,
  HighlightsSection,
  IntroductionSection,
  NewArrivalsSection,
  TestimonialsSection,
} from "@/components/public/home-sections";

function mediaIds(sections: HomepageSection[]): string[] {
  const ids: (string | null)[] = [];
  for (const s of sections) {
    if (s.type === "hero") ids.push(s.content.desktop_media_id, s.content.mobile_media_id);
    if (s.type === "introduction" || s.type === "custom_forging" || s.type === "cta_banner") ids.push(s.content.media_id);
    if (s.type === "craftsmanship") ids.push(...s.content.steps.map((st) => st.media_id));
  }
  return ids.filter((v): v is string => Boolean(v));
}

/** Renders homepage sections (published revision on the site, draft sections in staff preview). */
export async function HomepageView({ sections, designs: designsOverride }: { sections: HomepageSection[]; designs?: HomepageDesigns }) {
  const featuredSection = sections.find((s) => s.type === "featured_products");
  const newArrivalsSection = sections.find((s) => s.type === "new_arrivals");
  const [media, categories, featured, newArrivals, settings] = await Promise.all([
    getMedia(mediaIds(sections)),
    getCategories(),
    featuredSection
      ? featuredSection.content.product_ids.length
        ? getProductCards(featuredSection.content.product_ids)
        : getFeaturedProducts(featuredSection.content.limit)
      : Promise.resolve([]),
    newArrivalsSection
      ? searchProducts({ sort: "newest", page: 1, perPage: newArrivalsSection.content.limit }).then((r) => r.items)
      : Promise.resolve([]),
    getSettings(),
  ]);
  const designs = designsOverride ?? settings.preferences.homepage_designs;
  const d = (key: Parameters<typeof designFor>[1]) => designFor(designs, key);
  const hasHero = sections.some((s) => s.type === "hero");

  return (
    <>
      {!hasHero && <h1 className="sr-only">Craftvik — hand-forged iron products</h1>}
      {sections.map((section) => {
        switch (section.type) {
          case "hero":
            return <HeroSection key={section.id} content={section.content} media={media} design={d("hero")} />;
          case "collections":
            return <CollectionsSection key={section.id} content={section.content} categories={categories} design={d("collections")} />;
          case "introduction":
            return <IntroductionSection key={section.id} content={section.content} media={media} design={d("introduction")} />;
          case "featured_products":
            return <FeaturedProductsSection key={section.id} content={section.content} products={featured} design={d("products")} />;
          case "craftsmanship":
            return <CraftsmanshipSection key={section.id} content={section.content} media={media} design={d("craftsmanship")} />;
          case "custom_forging":
            return <CustomForgingSection key={section.id} content={section.content} media={media} design={d("custom_forging")} />;
          case "highlights":
            return <HighlightsSection key={section.id} content={section.content} design={d("highlights")} />;
          case "new_arrivals":
            return <NewArrivalsSection key={section.id} content={section.content} products={newArrivals} design={d("products")} />;
          case "testimonials":
            return <TestimonialsSection key={section.id} content={section.content} design={d("testimonials")} />;
          case "cta_banner":
            return <CtaBannerSection key={section.id} content={section.content} media={media} design={d("cta_banner")} />;
          default:
            return null;
        }
      })}
    </>
  );
}
