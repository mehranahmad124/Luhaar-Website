import Image from "next/image";
import Link from "next/link";
import { ArrowRight, Globe, Hammer, Handshake, Package, Quote, Ruler, ShieldCheck, Star, Truck, type LucideIcon } from "lucide-react";
import type {
  CategorySummary,
  CollectionsContent,
  CraftsmanshipContent,
  CtaBannerContent,
  CustomForgingContent,
  FeaturedProductsContent,
  HeroContent,
  HighlightIcon,
  HighlightsContent,
  IntroductionContent,
  MediaImage,
  NewArrivalsContent,
  ProductCard,
  TestimonialsContent,
} from "@/lib/types";
import { mediaUrl, objectPosition, posterUrl } from "@/lib/media";
import { backgroundVideoSrc, parseVideo, videoFrameClass } from "@/lib/video";
import { BackgroundVideo, VideoPlayer } from "@/components/public/video-player";
import { CategoryCard } from "@/components/public/category-card";
import { ForgedImage } from "@/components/public/forged-image";
import { ProductCard as ProductCardView, ProductGrid } from "@/components/public/product-card";

type Media = Record<string, MediaImage>;

/** Centred heading with a short rule beneath it, used by the newer storefront-style sections. */
export function CenteredHeader({ eyebrow, title, intro, light }: { eyebrow?: string; title: string; intro?: string; light?: boolean }) {
  return (
    <div className="mx-auto mb-10 max-w-2xl text-center md:mb-12">
      {eyebrow && <p className={light ? "mb-3 text-[0.72rem] font-semibold tracking-[0.22em] text-sandstone uppercase" : "eyebrow mb-3"}>{eyebrow}</p>}
      <h2 className={light ? "font-serif text-title font-medium text-soft-white" : "heading-title"}>{title}</h2>
      <span className={`mx-auto mt-4 block h-px w-14 ${light ? "bg-sandstone/60" : "bg-bronze"}`} aria-hidden />
      {intro && <p className={`mt-4 text-[1.02rem] leading-relaxed ${light ? "text-soft-white/80" : "text-stone"}`}>{intro}</p>}
    </div>
  );
}

export function SectionHeader({ eyebrow, title, intro, action }: { eyebrow?: string; title: string; intro?: string; action?: { label: string; href: string } }) {
  return (
    <div className="mb-10 flex flex-col gap-4 md:mb-12 md:flex-row md:items-end md:justify-between">
      <div className="max-w-2xl">
        {eyebrow && <p className="eyebrow mb-3">{eyebrow}</p>}
        <h2 className="heading-title">{title}</h2>
        {intro && <p className="mt-3 text-[1.02rem] leading-relaxed text-stone">{intro}</p>}
      </div>
      {action && (
        <Link href={action.href} className="group inline-flex min-h-11 items-center gap-2 text-sm font-medium text-charcoal">
          <span className="link-underline">{action.label}</span>
          <ArrowRight className="h-4 w-4 text-bronze transition-transform group-hover:translate-x-1" aria-hidden />
        </Link>
      )}
    </div>
  );
}

/* 1 ─ Hero ───────────────────────────────────────────────────────────── */
export function HeroSection({ content, media, design = "overlay" }: { content: HeroContent; media: Media; design?: string }) {
  const desktop = content.desktop_media_id ? media[content.desktop_media_id] : undefined;
  const mobile = (content.mobile_media_id ? media[content.mobile_media_id] : undefined) ?? desktop;
  const placeholder = desktop?.isPlaceholder || mobile?.isPlaceholder;
  const bgSource = parseVideo(content.background_video_url);
  const backgroundVideo = bgSource ? backgroundVideoSrc(bgSource) : null;

  if (design === "stacked" || (design === "overlay" && content.text_below_image)) return <HeroTextBelow content={content} desktop={desktop} mobile={mobile} />;
  if (design !== "overlay") return <HeroDesign design={design} content={content} desktop={desktop} mobile={mobile} />;

  return (
    <section aria-labelledby="hero-heading" className="site-container pt-4 md:pt-6">
      <div className="relative overflow-hidden bg-iron">
        {/* Mobile crop (4:5) and desktop crop (21:9) — the browser downloads only the visible one. */}
        <div className="relative aspect-[4/5] sm:aspect-[16/10] lg:aspect-[21/9] lg:max-h-[min(72vh,42rem)] lg:w-full">
          {mobile && (
            <Image
              src={mediaUrl(mobile.path)}
              alt={mobile.alt}
              fill
              priority
              fetchPriority="high"
              sizes="100vw"
              unoptimized={mobile.path.endsWith(".svg")}
              className="object-cover lg:hidden"
              style={{ objectPosition: objectPosition(mobile) }}
            />
          )}
          {desktop && (
            <Image
              src={mediaUrl(desktop.path)}
              alt={desktop.alt}
              fill
              priority
              sizes="(min-width: 1344px) 1344px, 100vw"
              unoptimized={desktop.path.endsWith(".svg")}
              className="hidden object-cover lg:block"
              style={{ objectPosition: objectPosition(desktop) }}
            />
          )}
          {backgroundVideo && <BackgroundVideo src={backgroundVideo} />}
          <div className="absolute inset-0 bg-gradient-to-t from-charcoal/80 via-charcoal/35 to-charcoal/5 lg:bg-gradient-to-r lg:from-charcoal/80 lg:via-charcoal/40 lg:to-transparent" />
          {placeholder && (
            <span className="absolute top-3 right-3 bg-charcoal/80 px-2 py-0.5 text-[0.65rem] font-semibold tracking-[0.12em] text-soft-white uppercase">
              Placeholder image
            </span>
          )}
          <div className="absolute inset-0 flex items-end lg:items-center">
            <div className="max-w-xl p-6 sm:p-10 lg:p-16">
              <p className="mb-4 text-[0.7rem] font-semibold tracking-[0.26em] text-sandstone uppercase">Hand-forged in Sialkot</p>
              <h1 id="hero-heading" className="font-serif text-display font-medium text-soft-white">
                {content.heading}
              </h1>
              {content.description && <p className="mt-5 max-w-md text-[1.02rem] leading-relaxed text-sandstone">{content.description}</p>}
              <div className="mt-8 flex flex-wrap gap-3">
                <Link href={content.primary_cta.href} className="btn bg-soft-white text-charcoal hover:bg-sandstone">
                  {content.primary_cta.label}
                </Link>
                <Link href={content.secondary_cta.href} className="btn-ghost-light">
                  {content.secondary_cta.label}
                </Link>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

/** Hero for images that already carry a logo or text: the whole image, uncropped, with the copy underneath. */
function HeroTextBelow({ content, desktop, mobile }: { content: HeroContent; desktop?: MediaImage; mobile?: MediaImage }) {
  const ratio = (m?: MediaImage) => (m?.width && m?.height ? `${m.width} / ${m.height}` : "21 / 9");
  // Fades the bottom of the picture into the warm forge-black panel so image and text read as one banner.
  const fade = <div aria-hidden className="pointer-events-none absolute inset-x-0 bottom-0 h-1/3 bg-gradient-to-b from-transparent to-forge" />;
  return (
    <section aria-labelledby="hero-heading" className="site-container pt-3 sm:pt-4 md:pt-6">
      <div className="overflow-hidden bg-forge ring-1 ring-bronze/40">
        {mobile && (
          <div className="relative lg:hidden" style={{ aspectRatio: ratio(mobile) }}>
            <Image src={mediaUrl(mobile.path)} alt={mobile.alt} fill priority fetchPriority="high" sizes="100vw" className="object-cover" />
            {fade}
          </div>
        )}
        {desktop && (
          <div className="relative hidden lg:block" style={{ aspectRatio: ratio(desktop) }}>
            <Image src={mediaUrl(desktop.path)} alt={desktop.alt} fill priority sizes="(min-width: 1344px) 1344px, 100vw" className="object-cover" />
            {fade}
          </div>
        )}
        <div className="relative px-5 pt-2 pb-9 text-center sm:px-10 sm:pb-12 lg:px-16 lg:pt-4 lg:pb-14">
          <div aria-hidden className="mx-auto mb-5 flex max-w-xs items-center gap-3 text-bronze">
            <span className="h-px flex-1 bg-gradient-to-r from-transparent to-bronze/80" />
            <span className="h-2 w-2 rotate-45 border border-bronze" />
            <span className="h-px flex-1 bg-gradient-to-l from-transparent to-bronze/80" />
          </div>
          <p className="mb-3 text-[0.68rem] font-semibold tracking-[0.28em] text-ember uppercase sm:text-[0.72rem]">Hand-forged in Sialkot</p>
          <h1 id="hero-heading" className="mx-auto max-w-3xl font-serif text-[2.1rem] leading-[1.1] font-medium text-soft-white sm:text-5xl lg:text-[3.4rem]">
            {content.heading}
          </h1>
          {content.description && <p className="mx-auto mt-4 max-w-2xl text-[0.98rem] leading-relaxed text-sandstone/90 sm:mt-5 sm:text-[1.05rem]">{content.description}</p>}
          <div className="mt-7 flex flex-col justify-center gap-3 sm:mt-8 sm:flex-row">
            <Link href={content.primary_cta.href} className="btn bg-ember text-charcoal hover:bg-sandstone">
              {content.primary_cta.label}
            </Link>
            <Link href={content.secondary_cta.href} className="btn-ghost-light">
              {content.secondary_cta.label}
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}

/* 2 ─ Collections ────────────────────────────────────────────────────── */
export function CollectionsSection({ content, categories, design = "grid" }: { content: CollectionsContent; categories: CategorySummary[]; design?: string }) {
  const chosen = content.category_ids.length
    ? content.category_ids.map((id) => categories.find((c) => c.id === id)).filter((c): c is CategorySummary => Boolean(c))
    : categories.filter((c) => c.isFeatured && !c.parentId).slice(0, 6);
  if (chosen.length === 0) return null;
  if (design !== "grid") return <CollectionsDesign design={design} content={content} chosen={chosen} />;
  return (
    <section className="site-container py-[var(--spacing-section)]">
      <SectionHeader title={content.heading} intro={content.intro} action={{ label: "All collections", href: "/collections" }} />
      <ul className="grid grid-cols-2 gap-x-4 gap-y-8 sm:gap-x-6 sm:gap-y-12 lg:grid-cols-3">
        {chosen.map((c) => (
          <li key={c.id}>
            <CategoryCard category={c} />
          </li>
        ))}
      </ul>
    </section>
  );
}

/* 3 ─ Brand introduction ─────────────────────────────────────────────── */
export function IntroductionSection({ content, media, design = "split" }: { content: IntroductionContent; media: Media; design?: string }) {
  const image = content.media_id ? media[content.media_id] : undefined;
  const video = parseVideo(content.video_url);
  if (design === "overlap" && image && !video) {
    return (
      <section className="site-container py-[var(--spacing-section)]">
        <div className="relative grid lg:grid-cols-12 lg:items-center">
          <ForgedImage image={image} ratio="3/2" sizes="(min-width: 1024px) 66vw, 100vw" className="lg:col-span-8" />
          <div className="relative -mt-16 mx-4 border border-line bg-soft-white p-7 shadow-[0_20px_50px_rgb(0_0_0/0.12)] sm:mx-10 sm:p-10 lg:col-span-5 lg:col-start-8 lg:row-start-1 lg:mx-0 lg:mt-0">
            {content.eyebrow && <p className="eyebrow mb-4">{content.eyebrow}</p>}
            <h2 className="heading-title">{content.heading}</h2>
            <div className="mt-5 space-y-4 leading-[1.8] text-iron">
              {content.body.split(/\n{2,}/).map((para, i) => (
                <p key={i}>{para}</p>
              ))}
            </div>
            {content.link_label && content.link_href && (
              <Link href={content.link_href} className="group mt-6 inline-flex min-h-11 items-center gap-2 text-sm font-medium">
                <span className="link-underline">{content.link_label}</span>
                <ArrowRight className="h-4 w-4 text-bronze transition-transform group-hover:translate-x-1" aria-hidden />
              </Link>
            )}
          </div>
        </div>
      </section>
    );
  }
  return (
    <section className="border-y border-line bg-soft-white">
      <div className={`site-container grid items-center gap-10 py-[var(--spacing-section)] ${design === "centered" ? "" : "lg:grid-cols-2 lg:gap-20"}`}>
        <div className={design === "centered" ? "mx-auto max-w-2xl text-center" : design === "reverse" ? "max-w-xl lg:order-2" : "max-w-xl"}>
          {content.eyebrow && <p className="eyebrow mb-4">{content.eyebrow}</p>}
          <h2 className="heading-title">{content.heading}</h2>
          <div className="mt-6 space-y-4 text-[1.05rem] leading-[1.8] text-iron">
            {content.body.split(/\n{2,}/).map((p, i) => (
              <p key={i}>{p}</p>
            ))}
          </div>
          {content.link_label && content.link_href && (
            <Link href={content.link_href} className="group mt-8 inline-flex min-h-11 items-center gap-2 text-sm font-medium">
              <span className="link-underline">{content.link_label}</span>
              <ArrowRight className="h-4 w-4 text-bronze transition-transform group-hover:translate-x-1" aria-hidden />
            </Link>
          )}
        </div>
        {video ? (
          <VideoPlayer source={video} title={content.heading} poster={image && !image.isPlaceholder ? posterUrl(image.path) : undefined} className={videoFrameClass(video)} />
        ) : (
          image && <ForgedImage image={image} ratio={design === "centered" ? "21/9" : "4/3"} sizes={design === "centered" ? "(min-width: 1344px) 1344px, 100vw" : "(min-width: 1024px) 45vw, 100vw"} />
        )}
      </div>
    </section>
  );
}

/* 4 ─ Featured products ──────────────────────────────────────────────── */
export function FeaturedProductsSection({ content, products, design = "grid" }: { content: FeaturedProductsContent; products: ProductCard[]; design?: string }) {
  if (products.length === 0) return null;
  return (
    <section className="site-container py-[var(--spacing-section)]">
      <SectionHeader title={content.heading} intro={content.intro} action={{ label: "View the catalogue", href: "/collections" }} />
      <ProductRow design={design} products={products} />
    </section>
  );
}

/* 5 ─ Craftsmanship ──────────────────────────────────────────────────── */
export function CraftsmanshipSection({ content, media, design = "dark" }: { content: CraftsmanshipContent; media: Media; design?: string }) {
  if (design !== "dark") return <CraftsmanshipDesign design={design} content={content} media={media} />;
  return (
    <section className="bg-iron text-sandstone">
      <div className="site-container py-[var(--spacing-section)]">
        <div className="mb-12 flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
          <div className="max-w-2xl">
            <p className="mb-3 text-[0.72rem] font-semibold tracking-[0.22em] text-sandstone uppercase">Process</p>
            <h2 className="font-serif text-title font-medium text-soft-white">{content.heading}</h2>
            {content.intro && <p className="mt-3 leading-relaxed text-sandstone/90">{content.intro}</p>}
          </div>
          {content.link_label && content.link_href && (
            <Link href={content.link_href} className="group inline-flex min-h-11 items-center gap-2 text-sm font-medium text-soft-white">
              <span className="underline decoration-sandstone/50 underline-offset-[5px] group-hover:decoration-soft-white">{content.link_label}</span>
              <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" aria-hidden />
            </Link>
          )}
        </div>
        <ol className="grid gap-x-6 gap-y-6 sm:grid-cols-2 sm:gap-y-10 lg:grid-cols-4">
          {content.steps.map((step, i) => {
            const image = step.media_id ? media[step.media_id] : undefined;
            return (
              // Phones: a compact row (small picture beside the text). Larger screens: picture above the text.
              <li key={i} className="flex gap-4 border-t border-soft-white/15 pt-5 sm:block">
                {image && <ForgedImage image={image} ratio="4/3" sizes="(min-width: 1024px) 22vw, (min-width: 640px) 45vw, 35vw" className="w-[38%] shrink-0 self-start bg-charcoal sm:mb-5 sm:w-auto" />}
                <div className="min-w-0">
                  <p className="font-serif text-sm text-sandstone/80">{String(i + 1).padStart(2, "0")}</p>
                  <h3 className="mt-1 font-serif text-xl text-soft-white sm:text-2xl">{step.title}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-sandstone/90">{step.body}</p>
                </div>
              </li>
            );
          })}
        </ol>
      </div>
    </section>
  );
}

/* 6 ─ Custom forging & international inquiries ──────────────────────── */
export function CustomForgingSection({ content, media, design = "boxed" }: { content: CustomForgingContent; media: Media; design?: string }) {
  const image = content.media_id ? media[content.media_id] : undefined;
  if (design !== "boxed") return <CustomForgingDesign design={design} content={content} media={media} />;
  return (
    <section className="site-container py-[var(--spacing-section)]">
      <div className={`grid items-center gap-10 border border-line bg-soft-white p-8 sm:p-12 lg:p-16 ${image ? "lg:grid-cols-[1.2fr_1fr]" : ""}`}>
        <div className="max-w-2xl">
          <p className="eyebrow mb-4">Work with us</p>
          <h2 className="heading-title">{content.heading}</h2>
          <p className="mt-5 text-[1.05rem] leading-[1.8] text-iron">{content.body}</p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link href={content.cta.href} className="btn-primary">
              {content.cta.label}
            </Link>
            <Link href="/contact?type=wholesale" className="btn-outline">
              Wholesale inquiry
            </Link>
          </div>
        </div>
        {image && <ForgedImage image={image} ratio="4/3" sizes="(min-width: 1024px) 40vw, 100vw" />}
      </div>
    </section>
  );
}

/* 7 ─ Highlights strip ───────────────────────────────────────────────── */
const HIGHLIGHT_ICON: Record<HighlightIcon, LucideIcon> = {
  hammer: Hammer,
  globe: Globe,
  truck: Truck,
  package: Package,
  shield: ShieldCheck,
  ruler: Ruler,
  handshake: Handshake,
  star: Star,
};

export function HighlightsSection({ content, design = "strip" }: { content: HighlightsContent; design?: string }) {
  if (content.items.length === 0) return null;
  const cols = content.items.length >= 4 ? "lg:grid-cols-4" : content.items.length === 3 ? "lg:grid-cols-3" : "lg:grid-cols-2";
  if (design === "marquee") {
    // Repeat the points so each half of the strip is wider than a large screen (no gap as it loops).
    const repeats = Math.ceil(8 / content.items.length);
    const row = (copy: number) =>
      content.items.map((item, i) => {
        const hidden = copy > 0;
        const Icon = HIGHLIGHT_ICON[item.icon] ?? Star;
        return (
          <li key={`${copy}-${i}`} aria-hidden={hidden || undefined} className="flex shrink-0 items-center gap-3 px-8">
            <Icon className="h-5 w-5 text-sandstone" strokeWidth={1.6} aria-hidden />
            <span className="font-serif text-xl whitespace-nowrap text-soft-white">{item.title}</span>
            <span className="ml-8 text-bronze" aria-hidden>
              ✦
            </span>
          </li>
        );
      });
    return (
      <section aria-label="Why buy from us" className="marquee bg-iron py-5">
        <ul className="marquee-track flex">{Array.from({ length: repeats * 2 }, (_, copy) => row(copy))}</ul>
      </section>
    );
  }
  if (design === "numbered") {
    return (
      <section aria-label="Why buy from us" className="border-y border-line">
        <ol className={`site-container grid gap-8 py-12 sm:grid-cols-2 md:py-14 ${cols}`}>
          {content.items.map((item, i) => (
            <li key={i} className="flex gap-4">
              <span className="font-serif text-5xl leading-none text-bronze/60">{String(i + 1).padStart(2, "0")}</span>
              <div className="min-w-0 border-l border-line pl-4">
                <p className="font-serif text-lg leading-snug text-charcoal">{item.title}</p>
                {item.body && <p className="mt-1 text-sm leading-relaxed text-stone">{item.body}</p>}
              </div>
            </li>
          ))}
        </ol>
      </section>
    );
  }
  if (design === "inline") {
    return (
      <section aria-label="Why buy from us" className="border-y border-line bg-soft-white">
        <ul className="site-container flex flex-wrap items-center justify-center gap-x-8 gap-y-3 py-4 sm:gap-x-12">
          {content.items.map((item, i) => {
            const Icon = HIGHLIGHT_ICON[item.icon] ?? Star;
            return (
              <li key={i} className="flex items-center gap-2 text-sm font-medium text-charcoal">
                <Icon className="h-4 w-4 text-bronze-strong" aria-hidden />
                {item.title}
              </li>
            );
          })}
        </ul>
      </section>
    );
  }
  const dark = design === "dark";
  const cards = design === "cards";
  return (
    <section aria-label="Why buy from us" className={dark ? "bg-iron" : cards ? "" : "bg-sandstone/45"}>
      <ul className={`site-container grid grid-cols-2 ${cards ? "gap-4 py-[var(--spacing-section)] sm:gap-5" : "gap-y-8 py-10 md:py-12"} ${cols}`}>
        {content.items.map((item, i) => {
          const Icon = HIGHLIGHT_ICON[item.icon] ?? Star;
          return (
            <li
              key={i}
              className={
                cards
                  ? "flex flex-col items-center border border-line bg-soft-white px-4 py-6 text-center sm:px-6"
                  : `flex flex-col items-center px-3 text-center sm:px-6 lg:flex-row lg:items-start lg:gap-4 lg:text-left ${i > 0 ? (dark ? "lg:border-l lg:border-soft-white/15" : "lg:border-l lg:border-bronze/25") : ""}`
              }
            >
              <span
                className={`grid h-14 w-14 shrink-0 place-items-center rounded-full ${dark ? "bg-soft-white/10 text-sandstone ring-1 ring-soft-white/20" : "bg-soft-white text-bronze-strong shadow-[0_2px_10px_rgb(0_0_0/0.06)] ring-1 ring-bronze/20"} ${cards ? "bg-parchment" : ""}`}
              >
                <Icon className="h-6 w-6" strokeWidth={1.6} aria-hidden />
              </span>
              <div className={`min-w-0 ${cards ? "mt-4" : "mt-3 lg:mt-1"}`}>
                <p className={`font-serif text-lg leading-snug ${dark ? "text-soft-white" : "text-charcoal"}`}>{item.title}</p>
                {item.body && <p className={`mt-1 text-sm leading-relaxed ${dark ? "text-sandstone" : "text-stone"}`}>{item.body}</p>}
              </div>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

/* 8 ─ New arrivals ───────────────────────────────────────────────────── */
export function NewArrivalsSection({ content, products, design = "grid" }: { content: NewArrivalsContent; products: ProductCard[]; design?: string }) {
  if (products.length === 0) return null;
  return (
    <section className="site-container py-[var(--spacing-section)]">
      <CenteredHeader eyebrow="Just forged" title={content.heading} intro={content.intro} />
      <ProductRow design={design} products={products} />
      <div className="mt-10 text-center">
        <Link href="/collections?sort=newest" className="btn-outline">
          View all new arrivals
        </Link>
      </div>
    </section>
  );
}

/* 9 ─ Customer testimonials ──────────────────────────────────────────── */
function Stars({ rating, className }: { rating: number; className?: string }) {
  return (
    <span className={`inline-flex gap-0.5 ${className ?? ""}`} role="img" aria-label={`${rating} out of 5 stars`}>
      {[1, 2, 3, 4, 5].map((n) => (
        <Star key={n} className={`h-4 w-4 ${n <= rating ? "fill-bronze text-bronze" : "fill-transparent text-bronze/35"}`} aria-hidden />
      ))}
    </span>
  );
}

export function TestimonialsSection({ content, design = "cards" }: { content: TestimonialsContent; design?: string }) {
  if (content.items.length === 0) return null;
  const ratings = content.items.map((t) => Math.min(5, Math.max(1, Math.round(t.rating ?? 5))));
  const average = ratings.reduce((a, b) => a + b, 0) / ratings.length;
  if (design !== "cards") return <TestimonialsDesign design={design} content={content} ratings={ratings} />;
  return (
    <section className="bg-soft-white">
      <div className="site-container py-[var(--spacing-section)]">
        <CenteredHeader title={content.heading} intro={content.intro} />
        <div className="-mt-4 mb-10 flex flex-col items-center gap-1 text-center md:-mt-6">
          <span className="flex items-center gap-2">
            <Stars rating={Math.round(average)} />
            <span className="font-serif text-lg text-charcoal">{average.toFixed(1)}</span>
          </span>
          <span className="text-xs text-stone">
            From {content.items.length} {content.items.length === 1 ? "review" : "reviews"} by our buyers
          </span>
        </div>
        <ul className="flex flex-wrap justify-center gap-5">
          {content.items.map((t, i) => (
            <li key={i} className="w-full md:w-[calc((100%-1.25rem)/2)] lg:w-[calc((100%-2.5rem)/3)]">
              <figure className="flex h-full flex-col rounded-sm border border-line bg-parchment p-6 shadow-[0_1px_0_rgb(0_0_0/0.02)] transition-shadow hover:shadow-[0_10px_30px_rgb(0_0_0/0.07)] sm:p-7">
                <Quote className="h-7 w-7 fill-bronze/25 text-bronze" aria-hidden />
                <blockquote className="mt-4 flex-1 text-[1.02rem] leading-relaxed text-iron">&ldquo;{t.quote}&rdquo;</blockquote>
                <figcaption className="mt-6 flex flex-wrap items-end justify-between gap-3 border-t border-line pt-4 text-sm">
                  <span className="min-w-0">
                    <span className="block font-serif text-base text-charcoal">{t.name}</span>
                    {t.detail && <span className="block truncate text-xs text-stone">{t.detail}</span>}
                  </span>
                  <span className="flex flex-col items-end gap-1.5">
                    <Stars rating={ratings[i]!} />
                    {t.verified && <span className="rounded-full bg-bronze/12 px-2 py-0.5 text-[0.65rem] font-semibold tracking-[0.12em] text-bronze-strong uppercase">Verified buyer</span>}
                  </span>
                </figcaption>
              </figure>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

/* 10 ─ Promo banner ──────────────────────────────────────────────────── */
export function CtaBannerSection({ content, media, design = "dark" }: { content: CtaBannerContent; media: Media; design?: string }) {
  const image = content.media_id ? media[content.media_id] : undefined;
  if (design === "compact") {
    return (
      <section className="bg-charcoal text-soft-white">
        <div className="site-container flex flex-col items-center justify-between gap-4 py-6 text-center sm:flex-row sm:text-left">
          <p className="font-serif text-xl sm:text-2xl">
            {content.eyebrow && <span className="mr-3 align-middle text-[0.68rem] font-sans font-semibold tracking-[0.22em] text-sandstone uppercase">{content.eyebrow}</span>}
            {content.heading}
          </p>
          <Link href={content.cta.href} className="btn shrink-0 bg-parchment text-charcoal hover:bg-soft-white">
            {content.cta.label}
            <ArrowRight className="h-4 w-4" aria-hidden />
          </Link>
        </div>
      </section>
    );
  }
  if (design === "ribbon") {
    return (
      <section className="bg-bronze-strong text-soft-white">
        <div className="site-container py-[calc(var(--spacing-section)*0.8)] text-center">
          {content.eyebrow && <p className="mb-3 text-[0.72rem] font-semibold tracking-[0.22em] text-soft-white/80 uppercase">{content.eyebrow}</p>}
          <h2 className="mx-auto max-w-3xl font-serif text-[clamp(1.9rem,1.4rem+2vw,3rem)] leading-[1.1] font-medium">{content.heading}</h2>
          {content.body && <p className="mx-auto mt-4 max-w-xl leading-relaxed text-soft-white/90">{content.body}</p>}
          <Link href={content.cta.href} className="btn mt-8 bg-soft-white text-charcoal hover:bg-parchment">
            {content.cta.label}
            <ArrowRight className="h-4 w-4" aria-hidden />
          </Link>
        </div>
      </section>
    );
  }
  if (design === "diagonal" && image) {
    return (
      <section className="relative grid overflow-hidden bg-charcoal text-soft-white lg:min-h-[26rem] lg:grid-cols-2">
        <div className="relative z-10 flex items-center px-[var(--gutter,1.25rem)] py-[var(--spacing-section)] sm:px-12 lg:px-16">
          <div className="max-w-lg">
            {content.eyebrow && <p className="mb-4 text-[0.72rem] font-semibold tracking-[0.22em] text-sandstone uppercase">{content.eyebrow}</p>}
            <h2 className="font-serif text-[clamp(2rem,1.5rem+2vw,3rem)] leading-[1.1] font-medium">{content.heading}</h2>
            {content.body && <p className="mt-4 leading-relaxed text-sandstone">{content.body}</p>}
            <Link href={content.cta.href} className="btn mt-8 bg-parchment text-charcoal hover:bg-soft-white">
              {content.cta.label}
              <ArrowRight className="h-4 w-4" aria-hidden />
            </Link>
          </div>
        </div>
        <ForgedImage image={image} ratio="16/10" sizes="(min-width: 1024px) 55vw, 100vw" className="lg:absolute lg:inset-y-0 lg:right-0 lg:aspect-auto lg:w-[55%] lg:[clip-path:polygon(16%_0,100%_0,100%_100%,0_100%)]" />
      </section>
    );
  }
  if (design === "light") {
    return (
      <section className="bg-sandstone/45">
        <div className={`site-container grid items-center gap-10 py-[var(--spacing-section)] ${image ? "lg:grid-cols-2 lg:gap-16" : ""}`}>
          <div className={image ? "max-w-xl" : "mx-auto max-w-2xl text-center"}>
            {content.eyebrow && <p className="eyebrow mb-4">{content.eyebrow}</p>}
            <h2 className="heading-title">{content.heading}</h2>
            {content.body && <p className="mt-4 text-[1.05rem] leading-relaxed text-iron">{content.body}</p>}
            <Link href={content.cta.href} className="btn-primary mt-8">
              {content.cta.label}
              <ArrowRight className="h-4 w-4" aria-hidden />
            </Link>
          </div>
          {image && <ForgedImage image={image} ratio="4/3" sizes="(min-width: 1024px) 45vw, 100vw" />}
        </div>
      </section>
    );
  }
  if (design === "fullbleed" && image) {
    return (
      <section className="relative isolate overflow-hidden bg-charcoal text-soft-white">
        <Image src={mediaUrl(image.path)} alt="" fill sizes="100vw" unoptimized={image.path.endsWith(".svg")} className="-z-10 object-cover" style={{ objectPosition: objectPosition(image) }} />
        <div className="absolute inset-0 -z-10 bg-charcoal/65" aria-hidden />
        <div className="site-container py-[calc(var(--spacing-section)*1.3)] text-center">
          <div className="mx-auto max-w-2xl">
            {content.eyebrow && <p className="mb-4 text-[0.72rem] font-semibold tracking-[0.22em] text-sandstone uppercase">{content.eyebrow}</p>}
            <h2 className="font-serif text-[clamp(2rem,1.5rem+2vw,3.25rem)] leading-[1.1] font-medium text-soft-white">{content.heading}</h2>
            {content.body && <p className="mt-5 text-[1.05rem] leading-relaxed text-soft-white/85">{content.body}</p>}
            <Link href={content.cta.href} className="btn mt-8 bg-parchment text-charcoal hover:bg-soft-white">
              {content.cta.label}
              <ArrowRight className="h-4 w-4" aria-hidden />
            </Link>
          </div>
        </div>
      </section>
    );
  }
  const text = (
    <div className={image ? "max-w-xl" : "mx-auto max-w-2xl text-center"}>
      {content.eyebrow && (
        <p className={`mb-4 flex items-center gap-3 text-[0.72rem] font-semibold tracking-[0.22em] text-sandstone uppercase ${image ? "" : "justify-center"}`}>
          <span className="h-px w-8 bg-sandstone/60" aria-hidden />
          {content.eyebrow}
          {!image && <span className="h-px w-8 bg-sandstone/60" aria-hidden />}
        </p>
      )}
      <h2 className="font-serif text-[clamp(2rem,1.5rem+2vw,3.25rem)] font-medium leading-[1.1] text-soft-white">{content.heading}</h2>
      {content.body && <p className="mt-5 text-[1.05rem] leading-relaxed text-soft-white/80">{content.body}</p>}
      <Link href={content.cta.href} className="btn mt-8 bg-parchment text-charcoal hover:bg-soft-white">
        {content.cta.label}
        <ArrowRight className="h-4 w-4" aria-hidden />
      </Link>
    </div>
  );
  return (
    <section className="relative isolate overflow-hidden bg-charcoal text-soft-white">
      {/* Soft light from the top corner, so the band reads as a feature rather than a flat block. */}
      <div className="pointer-events-none absolute -top-40 -left-40 -z-10 h-[28rem] w-[28rem] rounded-full bg-sandstone/10 blur-3xl" aria-hidden />
      {image ? (
        <div className="site-container grid items-center gap-10 py-[var(--spacing-section)] lg:grid-cols-2 lg:gap-16">
          {text}
          <div className="relative">
            <span className="absolute -inset-3 -z-10 hidden border border-sandstone/30 lg:block" aria-hidden />
            <ForgedImage image={image} ratio="4/3" sizes="(min-width: 1024px) 45vw, 100vw" />
          </div>
        </div>
      ) : (
        <div className="site-container py-[var(--spacing-section)]">{text}</div>
      )}
    </section>
  );
}

/* ═══ Alternative section designs (Admin → Layout) ═══════════════════════
 * Each section's first design is its original look above; these are the others. */

function HeroCopy({ content, tone, align = "left" }: { content: HeroContent; tone: "light" | "dark"; align?: "left" | "center" }) {
  const light = tone === "light";
  return (
    <div className={align === "center" ? "mx-auto max-w-3xl text-center" : "max-w-xl"}>
      <p className={`mb-4 text-[0.7rem] font-semibold tracking-[0.26em] uppercase ${light ? "text-sandstone" : "text-bronze-strong"}`}>Hand-forged in Sialkot</p>
      <h1 id="hero-heading" className={`font-serif text-display font-medium ${light ? "text-soft-white" : "text-charcoal"}`}>
        {content.heading}
      </h1>
      {content.description && <p className={`mt-5 text-[1.02rem] leading-relaxed ${align === "center" ? "mx-auto max-w-xl" : "max-w-md"} ${light ? "text-sandstone" : "text-iron"}`}>{content.description}</p>}
      <div className={`mt-8 flex flex-wrap gap-3 ${align === "center" ? "justify-center" : ""}`}>
        <Link href={content.primary_cta.href} className={light ? "btn bg-soft-white text-charcoal hover:bg-sandstone" : "btn-primary"}>
          {content.primary_cta.label}
        </Link>
        <Link href={content.secondary_cta.href} className={light ? "btn-ghost-light" : "btn-outline"}>
          {content.secondary_cta.label}
        </Link>
      </div>
    </div>
  );
}

function HeroImage({ image, sizes, className }: { image?: MediaImage; sizes: string; className?: string }) {
  if (!image) return <div className={`bg-sandstone/60 ${className ?? ""}`} />;
  return (
    <div className={`relative overflow-hidden bg-iron ${className ?? ""}`}>
      <Image src={mediaUrl(image.path)} alt={image.alt} fill priority fetchPriority="high" sizes={sizes} unoptimized={image.path.endsWith(".svg")} className="object-cover" style={{ objectPosition: objectPosition(image) }} />
      {image.isPlaceholder && <span className="absolute top-3 right-3 bg-charcoal/80 px-2 py-0.5 text-[0.65rem] font-semibold tracking-[0.12em] text-soft-white uppercase">Placeholder image</span>}
    </div>
  );
}

export function HeroDesign({ design, content, desktop, mobile }: { design: string; content: HeroContent; desktop?: MediaImage; mobile?: MediaImage }) {
  switch (design) {
    case "split":
      return (
        <section aria-labelledby="hero-heading" className="site-container pt-4 md:pt-6">
          <div className="grid items-center gap-8 border border-line bg-soft-white p-6 sm:p-10 lg:grid-cols-[1.1fr_1fr] lg:gap-14 lg:p-14">
            <HeroCopy content={content} tone="dark" />
            <div className="relative mx-auto w-full max-w-md lg:max-w-none">
              <span className="absolute -inset-3 hidden border border-bronze/40 lg:block" aria-hidden />
              <HeroImage image={mobile ?? desktop} sizes="(min-width: 1024px) 40vw, 90vw" className="relative aspect-[4/5]" />
            </div>
          </div>
        </section>
      );
    case "centered":
      return (
        <section aria-labelledby="hero-heading" className="site-container pt-10 md:pt-16">
          <HeroCopy content={content} tone="dark" align="center" />
          <HeroImage image={desktop ?? mobile} sizes="(min-width: 1344px) 1344px, 100vw" className="mt-10 aspect-[4/3] sm:aspect-[16/9] lg:aspect-[21/9] md:mt-14" />
        </section>
      );
    case "badge":
      return (
        <section aria-labelledby="hero-heading" className="site-container pt-4 md:pt-6">
          <div className="relative">
            <HeroImage image={desktop ?? mobile} sizes="(min-width: 1344px) 1344px, 100vw" className="aspect-[4/5] sm:aspect-[16/10] lg:aspect-[21/9] lg:max-h-[min(72vh,42rem)] lg:w-full" />
            <div className="relative -mt-24 mx-4 border border-line bg-parchment/95 p-6 shadow-[0_18px_40px_rgb(0_0_0/0.18)] backdrop-blur-sm sm:mx-8 sm:p-10 lg:absolute lg:bottom-10 lg:left-10 lg:mx-0 lg:mt-0 lg:max-w-lg">
              <HeroCopy content={content} tone="dark" />
            </div>
          </div>
        </section>
      );
    case "minimal":
      return (
        <section aria-labelledby="hero-heading" className="bg-sandstone/40">
          <div className="site-container py-20 sm:py-28 lg:py-32">
            <span className="mx-auto mb-8 block h-px w-16 bg-bronze" aria-hidden />
            <HeroCopy content={content} tone="dark" align="center" />
          </div>
        </section>
      );
    case "arch":
      return (
        <section aria-labelledby="hero-heading" className="site-container pt-8 md:pt-12">
          <div className="grid items-center gap-10 lg:grid-cols-[1.1fr_1fr] lg:gap-16">
            <HeroCopy content={content} tone="dark" />
            <div className="relative mx-auto w-full max-w-md">
              <span className="absolute -inset-3 rounded-t-full border border-bronze/45" aria-hidden />
              <HeroImage image={mobile ?? desktop} sizes="(min-width: 1024px) 36vw, 90vw" className="relative aspect-[3/4] rounded-t-full" />
            </div>
          </div>
        </section>
      );
    case "diagonal":
      return (
        <section aria-labelledby="hero-heading" className="site-container pt-4 md:pt-6">
          <div className="relative grid overflow-hidden bg-iron lg:min-h-[min(72vh,40rem)] lg:grid-cols-2">
            <HeroImage image={desktop ?? mobile} sizes="(min-width: 1024px) 60vw, 100vw" className="aspect-[4/3] lg:absolute lg:inset-y-0 lg:right-0 lg:aspect-auto lg:w-[58%] lg:[clip-path:polygon(18%_0,100%_0,100%_100%,0_100%)]" />
            <div className="relative flex items-center p-6 sm:p-10 lg:p-16">
              <HeroCopy content={content} tone="light" />
            </div>
          </div>
        </section>
      );
    case "glass":
      return (
        <section aria-labelledby="hero-heading" className="site-container pt-4 md:pt-6">
          <div className="relative grid min-h-[34rem] place-items-center overflow-hidden p-4 sm:p-10 lg:min-h-[min(76vh,44rem)]">
            <HeroImage image={desktop ?? mobile} sizes="(min-width: 1344px) 1344px, 100vw" className="!absolute inset-0" />
            <div className="relative w-full max-w-2xl border border-soft-white/40 bg-parchment/75 p-6 shadow-[0_24px_60px_rgb(0_0_0/0.25)] backdrop-blur-md sm:p-12">
              <HeroCopy content={content} tone="dark" align="center" />
            </div>
          </div>
        </section>
      );
    default:
      return null;
  }
}

/* Collections */
export function CollectionsDesign({ design, content, chosen }: { design: string; content: CollectionsContent; chosen: CategorySummary[] }) {
  const header = <SectionHeader title={content.heading} intro={content.intro} action={{ label: "All collections", href: "/collections" }} />;
  let body: React.ReactNode = null;
  switch (design) {
    case "circles":
      body = (
        <ul className="flex flex-wrap justify-center gap-x-6 gap-y-8 sm:gap-x-10">
          {chosen.map((c) => (
            <li key={c.id} className="w-28 sm:w-36">
              <Link href={`/collections/${c.slug}`} className="group block text-center">
                <span className="block overflow-hidden rounded-full ring-1 ring-line transition-shadow group-hover:ring-2 group-hover:ring-bronze">
                  <ForgedImage image={c.cover} ratio="1/1" sizes="160px" imgClassName="transition-transform duration-700 group-hover:scale-[1.05]" />
                </span>
                <span className="mt-3 block font-serif text-lg leading-tight text-charcoal">{c.name}</span>
              </Link>
            </li>
          ))}
        </ul>
      );
      break;
    case "spotlight": {
      const [first, ...rest] = chosen;
      body = (
        <div className="grid gap-6 lg:grid-cols-2 lg:gap-8">
          {first && <CategoryCard category={first} />}
          <ul className="grid grid-cols-2 gap-x-4 gap-y-8 sm:gap-x-6">
            {rest.slice(0, 4).map((c) => (
              <li key={c.id}>
                <CategoryCard category={c} showDescription={false} />
              </li>
            ))}
          </ul>
        </div>
      );
      break;
    }
    case "tiles":
      body = (
        <ul className="grid gap-4 sm:grid-cols-2 sm:gap-6 lg:grid-cols-3">
          {chosen.map((c) => (
            <li key={c.id}>
              <Link href={`/collections/${c.slug}`} className="group relative block overflow-hidden">
                <ForgedImage image={c.cover} ratio="16/10" sizes="(min-width: 1024px) 30vw, (min-width: 640px) 45vw, 90vw" imgClassName="transition-transform duration-700 group-hover:scale-[1.04]" />
                <span className="absolute inset-0 bg-gradient-to-t from-charcoal/80 via-charcoal/20 to-transparent" aria-hidden />
                <span className="absolute inset-x-0 bottom-0 flex items-end justify-between gap-2 p-5">
                  <span className="font-serif text-2xl leading-tight text-soft-white">{c.name}</span>
                  <ArrowRight className="mb-1 h-5 w-5 shrink-0 text-soft-white transition-transform group-hover:translate-x-1" aria-hidden />
                </span>
              </Link>
            </li>
          ))}
        </ul>
      );
      break;
    case "carousel":
      body = (
        <ul className="-mx-[var(--gutter,1.25rem)] flex snap-x snap-mandatory gap-4 overflow-x-auto px-[var(--gutter,1.25rem)] pb-4 sm:gap-6" tabIndex={0} aria-label={`${content.heading}, scroll sideways for more`}>
          {chosen.map((c) => (
            <li key={c.id} className="w-[68%] shrink-0 snap-start sm:w-[40%] lg:w-[23%]">
              <CategoryCard category={c} showDescription={false} />
            </li>
          ))}
        </ul>
      );
      break;
    case "list":
      body = (
        <ul className="divide-y divide-line border-y border-line">
          {chosen.map((c) => (
            <li key={c.id}>
              <Link href={`/collections/${c.slug}`} className="group flex items-center gap-4 py-4 sm:gap-6">
                <span className="w-16 shrink-0 overflow-hidden sm:w-20">
                  <ForgedImage image={c.cover} ratio="1/1" sizes="80px" />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block font-serif text-xl text-charcoal sm:text-2xl">{c.name}</span>
                  {c.description && <span className="mt-0.5 line-clamp-1 block text-sm text-stone">{c.description}</span>}
                </span>
                <ArrowRight className="h-5 w-5 shrink-0 text-bronze transition-transform group-hover:translate-x-1" aria-hidden />
              </Link>
            </li>
          ))}
        </ul>
      );
      break;
    case "masonry": {
      const ratios = ["4/5", "1/1", "3/4", "4/3", "4/5", "1/1"];
      body = (
        <ul className="columns-2 gap-4 sm:gap-6 lg:columns-3">
          {chosen.map((c, i) => (
            <li key={c.id} className="mb-4 break-inside-avoid sm:mb-6">
              <Link href={`/collections/${c.slug}`} className="group relative block overflow-hidden">
                <ForgedImage image={c.cover} ratio={ratios[i % ratios.length]!} sizes="(min-width: 1024px) 30vw, 45vw" imgClassName="transition-transform duration-700 group-hover:scale-[1.04]" />
                <span className="absolute inset-0 bg-gradient-to-t from-charcoal/75 via-transparent to-transparent" aria-hidden />
                <span className="absolute inset-x-0 bottom-0 p-4 font-serif text-xl leading-tight text-soft-white sm:text-2xl">{c.name}</span>
              </Link>
            </li>
          ))}
        </ul>
      );
      break;
    }
    case "numbered":
      body = (
        <ol className="grid gap-x-12 md:grid-cols-2">
          {chosen.map((c, i) => (
            <li key={c.id} className="border-t border-line">
              <Link href={`/collections/${c.slug}`} className="group grid grid-cols-[auto_1fr_4.5rem] items-center gap-4 py-5 sm:gap-6">
                <span className="font-serif text-4xl leading-none text-bronze/70 transition-colors group-hover:text-bronze-strong sm:text-5xl">{String(i + 1).padStart(2, "0")}</span>
                <span className="min-w-0">
                  <span className="block font-serif text-xl text-charcoal sm:text-2xl">{c.name}</span>
                  {c.description && <span className="mt-0.5 line-clamp-1 block text-sm text-stone">{c.description}</span>}
                </span>
                <span className="overflow-hidden">
                  <ForgedImage image={c.cover} ratio="1/1" sizes="72px" imgClassName="transition-transform duration-700 group-hover:scale-[1.08]" />
                </span>
              </Link>
            </li>
          ))}
        </ol>
      );
      break;
    case "quad":
      body = (
        <ul className="grid gap-4 sm:grid-cols-2 sm:gap-6">
          {chosen.slice(0, 4).map((c) => (
            <li key={c.id}>
              <Link href={`/collections/${c.slug}`} className="group relative block overflow-hidden">
                <ForgedImage image={c.cover} ratio="1/1" sizes="(min-width: 640px) 45vw, 90vw" imgClassName="transition-transform duration-700 group-hover:scale-[1.04]" />
                <span className="absolute inset-0 bg-charcoal/25 transition-colors group-hover:bg-charcoal/40" aria-hidden />
                <span className="absolute inset-0 grid place-items-center p-6 text-center">
                  <span>
                    <span className="block font-serif text-3xl text-soft-white sm:text-4xl">{c.name}</span>
                    <span className="mt-3 inline-flex items-center gap-1.5 border-b border-soft-white/70 pb-0.5 text-sm text-soft-white">
                      Explore <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" aria-hidden />
                    </span>
                  </span>
                </span>
              </Link>
            </li>
          ))}
        </ul>
      );
      break;
    case "arches":
      body = (
        <ul className="grid grid-cols-2 gap-x-4 gap-y-10 sm:gap-x-6 lg:grid-cols-3">
          {chosen.map((c) => (
            <li key={c.id}>
              <Link href={`/collections/${c.slug}`} className="group block text-center">
                <span className="block overflow-hidden rounded-t-full ring-1 ring-line transition-shadow group-hover:ring-2 group-hover:ring-bronze">
                  <ForgedImage image={c.cover} ratio="3/4" sizes="(min-width: 1024px) 30vw, 45vw" imgClassName="transition-transform duration-700 group-hover:scale-[1.04]" />
                </span>
                <span className="mt-4 block font-serif text-xl leading-tight text-charcoal sm:text-2xl">{c.name}</span>
              </Link>
            </li>
          ))}
        </ul>
      );
      break;
    default:
      return null;
  }
  return (
    <section className="site-container py-[var(--spacing-section)]">
      {header}
      {body}
    </section>
  );
}

/* Product rows (Featured products and New arrivals) */
export function ProductRow({ design, products }: { design: string; products: ProductCard[] }) {
  switch (design) {
    case "carousel":
      return (
        <ul className="-mx-[var(--gutter,1.25rem)] flex snap-x snap-mandatory gap-4 overflow-x-auto px-[var(--gutter,1.25rem)] pb-4 sm:gap-6" tabIndex={0} aria-label="Products, scroll sideways for more">
          {products.map((p) => (
            <li key={p.id} className="w-[64%] shrink-0 snap-start sm:w-[38%] lg:w-[23%]">
              <ProductCardView product={p} />
            </li>
          ))}
        </ul>
      );
    case "spotlight": {
      const [first, ...rest] = products;
      return (
        <div className="grid gap-x-6 gap-y-10 lg:grid-cols-2 lg:gap-x-8">
          {first && <ProductCardView product={first} />}
          <ul className="grid grid-cols-2 gap-x-4 gap-y-10 sm:gap-x-6">
            {rest.slice(0, 4).map((p) => (
              <li key={p.id}>
                <ProductCardView product={p} />
              </li>
            ))}
          </ul>
        </div>
      );
    }
    case "compact":
      return (
        <ul className="grid grid-cols-2 gap-x-3 gap-y-8 sm:grid-cols-3 sm:gap-x-4 lg:grid-cols-5 [&_.card-more]:hidden [&_.card-title]:text-[1.05rem]">
          {products.map((p) => (
            <li key={p.id}>
              <ProductCardView product={p} />
            </li>
          ))}
        </ul>
      );
    case "wide":
      return (
        <ul className="grid gap-6 md:grid-cols-2">
          {products.map((p) => (
            <li key={p.id}>
              <article className="group relative grid grid-cols-[38%_1fr] items-center gap-5 border border-line bg-soft-white p-3 transition-shadow hover:shadow-[0_10px_30px_rgb(0_0_0/0.07)] sm:gap-6 sm:p-4">
                <ForgedImage image={p.image} ratio="4/5" sizes="(min-width: 768px) 18vw, 36vw" imgClassName="transition-transform duration-700 group-hover:scale-[1.03]" />
                <div className="min-w-0 pr-2">
                  {p.category && <p className="text-[0.68rem] font-semibold tracking-[0.18em] text-bronze-strong uppercase">{p.category.name}</p>}
                  <h3 className="mt-1.5 font-serif text-xl leading-snug text-charcoal sm:text-2xl">
                    <Link href={`/products/${p.slug}`} className="after:absolute after:inset-0">
                      {p.name}
                    </Link>
                  </h3>
                  <p className="mt-1 text-xs tracking-wide text-stone">Ref. {p.sku}</p>
                  <span aria-hidden className="mt-4 inline-flex items-center gap-1.5 text-sm text-charcoal">
                    View details <ArrowRight className="h-4 w-4 text-bronze transition-transform group-hover:translate-x-1" />
                  </span>
                </div>
              </article>
            </li>
          ))}
        </ul>
      );
    case "masonry":
      return (
        <ul className="grid grid-cols-2 gap-x-4 gap-y-10 sm:gap-x-6 lg:grid-cols-4 [&>li:nth-child(even)]:mt-10 lg:[&>li:nth-child(even)]:mt-16">
          {products.map((p) => (
            <li key={p.id}>
              <ProductCardView product={p} />
            </li>
          ))}
        </ul>
      );
    case "duo":
      return (
        <ul className="grid gap-x-8 gap-y-12 sm:grid-cols-2 lg:gap-x-12 [&_.card-title]:text-2xl">
          {products.map((p) => (
            <li key={p.id}>
              <ProductCardView product={p} />
            </li>
          ))}
        </ul>
      );
    default:
      return <ProductGrid products={products} />;
  }
}

/* Craftsmanship */
export function CraftsmanshipDesign({ design, content, media }: { design: string; content: CraftsmanshipContent; media: Media }) {
  const link = content.link_label && content.link_href ? { label: content.link_label, href: content.link_href } : undefined;
  if (design === "light") {
    return (
      <section className="site-container py-[var(--spacing-section)]">
        <SectionHeader eyebrow="Process" title={content.heading} intro={content.intro} action={link} />
        <ol className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {content.steps.map((step, i) => {
            const image = step.media_id ? media[step.media_id] : undefined;
            return (
              <li key={i} className="border border-line bg-soft-white p-4">
                {image && <ForgedImage image={image} ratio="4/3" sizes="(min-width: 1024px) 22vw, (min-width: 640px) 45vw, 90vw" className="mb-4" />}
                <p className="font-serif text-sm text-bronze-strong">{String(i + 1).padStart(2, "0")}</p>
                <h3 className="mt-1 font-serif text-xl text-charcoal">{step.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-stone">{step.body}</p>
              </li>
            );
          })}
        </ol>
      </section>
    );
  }
  if (design === "timeline") {
    return (
      <section className="border-y border-line bg-soft-white">
        <div className="site-container py-[var(--spacing-section)]">
          <CenteredHeader eyebrow="Process" title={content.heading} intro={content.intro} />
          <ol className="relative mx-auto max-w-4xl space-y-10 before:absolute before:top-2 before:bottom-2 before:left-[1.1rem] before:w-px before:bg-line sm:before:left-[1.35rem]">
            {content.steps.map((step, i) => {
              const image = step.media_id ? media[step.media_id] : undefined;
              return (
                <li key={i} className="relative grid grid-cols-[2.25rem_1fr] gap-4 sm:grid-cols-[2.75rem_1fr] sm:gap-6">
                  <span className="relative z-10 grid h-9 w-9 place-items-center rounded-full border border-bronze bg-parchment font-serif text-sm text-bronze-strong sm:h-11 sm:w-11">{i + 1}</span>
                  <div className={`grid items-start gap-5 ${image ? "md:grid-cols-[1fr_14rem]" : ""}`}>
                    <div>
                      <h3 className="font-serif text-2xl text-charcoal">{step.title}</h3>
                      <p className="mt-2 leading-relaxed text-stone">{step.body}</p>
                    </div>
                    {image && <ForgedImage image={image} ratio="4/3" sizes="(min-width: 768px) 14rem, 80vw" />}
                  </div>
                </li>
              );
            })}
          </ol>
          {link && (
            <div className="mt-12 text-center">
              <Link href={link.href} className="btn-outline">
                {link.label}
              </Link>
            </div>
          )}
        </div>
      </section>
    );
  }
  if (design === "zigzag") {
    return (
      <section className="site-container py-[var(--spacing-section)]">
        <CenteredHeader eyebrow="Process" title={content.heading} intro={content.intro} />
        <ol className="space-y-14 lg:space-y-20">
          {content.steps.map((step, i) => {
            const image = step.media_id ? media[step.media_id] : undefined;
            return (
              <li key={i} className={`grid items-center gap-8 ${image ? "lg:grid-cols-2 lg:gap-16" : "mx-auto max-w-2xl"}`}>
                {image && <ForgedImage image={image} ratio="4/3" sizes="(min-width: 1024px) 45vw, 100vw" className={i % 2 ? "lg:order-2" : ""} />}
                <div className="max-w-xl">
                  <p className="font-serif text-6xl leading-none text-bronze/40">{String(i + 1).padStart(2, "0")}</p>
                  <h3 className="mt-3 font-serif text-3xl text-charcoal">{step.title}</h3>
                  <p className="mt-3 text-[1.05rem] leading-relaxed text-iron">{step.body}</p>
                </div>
              </li>
            );
          })}
        </ol>
        {link && (
          <div className="mt-14 text-center">
            <Link href={link.href} className="btn-outline">
              {link.label}
            </Link>
          </div>
        )}
      </section>
    );
  }
  return null;
}

/* Custom forging */
export function CustomForgingDesign({ design, content, media }: { design: string; content: CustomForgingContent; media: Media }) {
  const image = content.media_id ? media[content.media_id] : undefined;
  if (design === "dark") {
    return (
      <section className="bg-iron text-soft-white">
        <div className={`site-container grid items-center gap-10 py-[var(--spacing-section)] ${image ? "lg:grid-cols-[1.2fr_1fr]" : ""}`}>
          <div className="max-w-2xl">
            <p className="mb-4 text-[0.72rem] font-semibold tracking-[0.22em] text-sandstone uppercase">Work with us</p>
            <h2 className="font-serif text-title font-medium text-soft-white">{content.heading}</h2>
            <p className="mt-5 text-[1.05rem] leading-[1.8] text-sandstone">{content.body}</p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link href={content.cta.href} className="btn bg-soft-white text-charcoal hover:bg-sandstone">
                {content.cta.label}
              </Link>
              <Link href="/contact?type=wholesale" className="btn-ghost-light">
                Wholesale inquiry
              </Link>
            </div>
          </div>
          {image && <ForgedImage image={image} ratio="4/3" sizes="(min-width: 1024px) 40vw, 100vw" />}
        </div>
      </section>
    );
  }
  if (design === "centered") {
    return (
      <section className="site-container py-[var(--spacing-section)]">
        <div className="mx-auto max-w-2xl text-center">
          <p className="eyebrow mb-4">Work with us</p>
          <h2 className="heading-title">{content.heading}</h2>
          <span className="mx-auto mt-5 block h-px w-14 bg-bronze" aria-hidden />
          <p className="mt-5 text-[1.05rem] leading-[1.8] text-iron">{content.body}</p>
          <div className="mt-8 flex flex-wrap justify-center gap-3">
            <Link href={content.cta.href} className="btn-primary">
              {content.cta.label}
            </Link>
            <Link href="/contact?type=wholesale" className="btn-outline">
              Wholesale inquiry
            </Link>
          </div>
        </div>
      </section>
    );
  }
  if (design === "split") {
    return (
      <section className={`grid bg-iron text-soft-white ${image ? "lg:grid-cols-2" : ""}`}>
        {image && <ForgedImage image={image} ratio="4/3" sizes="(min-width: 1024px) 50vw, 100vw" className="lg:aspect-auto lg:h-full lg:min-h-[28rem]" />}
        <div className="flex items-center px-[var(--gutter,1.25rem)] py-[var(--spacing-section)] sm:px-12 lg:px-16">
          <div className="max-w-xl">
            <p className="mb-4 text-[0.72rem] font-semibold tracking-[0.22em] text-sandstone uppercase">Work with us</p>
            <h2 className="font-serif text-title font-medium text-soft-white">{content.heading}</h2>
            <p className="mt-5 text-[1.05rem] leading-[1.8] text-sandstone">{content.body}</p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link href={content.cta.href} className="btn bg-soft-white text-charcoal hover:bg-sandstone">
                {content.cta.label}
              </Link>
              <Link href="/contact?type=wholesale" className="btn-ghost-light">
                Wholesale inquiry
              </Link>
            </div>
          </div>
        </div>
      </section>
    );
  }
  if (design === "steps") {
    const steps = [
      { title: "Share your idea", body: "Send a sketch, photo or description — size, finish and quantity." },
      { title: "Receive a quote", body: "We reply with a price, lead time and any questions, usually within a day." },
      { title: "Forged and shipped", body: "Your piece is forged by hand, finished and shipped worldwide." },
    ];
    return (
      <section className="border-y border-line bg-soft-white">
        <div className="site-container py-[var(--spacing-section)]">
          <CenteredHeader eyebrow="Work with us" title={content.heading} intro={content.body} />
          <ol className="grid gap-5 md:grid-cols-3">
            {steps.map((step, i) => (
              <li key={i} className="relative border border-line bg-parchment p-6 sm:p-8">
                <span className="grid h-11 w-11 place-items-center rounded-full bg-iron font-serif text-lg text-soft-white">{i + 1}</span>
                <h3 className="mt-5 font-serif text-2xl text-charcoal">{step.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-stone">{step.body}</p>
              </li>
            ))}
          </ol>
          <div className="mt-10 flex flex-wrap justify-center gap-3">
            <Link href={content.cta.href} className="btn-primary">
              {content.cta.label}
            </Link>
            <Link href="/contact?type=wholesale" className="btn-outline">
              Wholesale inquiry
            </Link>
          </div>
        </div>
      </section>
    );
  }
  return null;
}

/* Testimonials */
function TestimonialsDesign({ design, content, ratings }: { design: string; content: TestimonialsContent; ratings: number[] }) {
  if (design === "quote") {
    const t = content.items[0]!;
    return (
      <section className="bg-soft-white">
        <div className="site-container py-[var(--spacing-section)]">
          <figure className="mx-auto max-w-3xl text-center">
            <p className="eyebrow mb-6">{content.heading}</p>
            <Quote className="mx-auto h-10 w-10 fill-bronze/25 text-bronze" aria-hidden />
            <blockquote className="mt-6 font-serif text-[clamp(1.5rem,1.2rem+1.4vw,2.4rem)] leading-snug text-charcoal">&ldquo;{t.quote}&rdquo;</blockquote>
            <Stars rating={ratings[0]!} className="mt-6 justify-center" />
            <figcaption className="mt-3 text-sm">
              <span className="font-medium text-charcoal">{t.name}</span>
              {t.detail && <span className="text-stone"> · {t.detail}</span>}
            </figcaption>
          </figure>
        </div>
      </section>
    );
  }
  if (design === "spotlight") {
    const [first, ...rest] = content.items;
    return (
      <section className="bg-soft-white">
        <div className="site-container py-[var(--spacing-section)]">
          <CenteredHeader title={content.heading} intro={content.intro} />
          <div className={`grid gap-5 ${rest.length ? "lg:grid-cols-[1.3fr_1fr]" : "mx-auto max-w-3xl"}`}>
            <figure className="flex flex-col justify-center bg-iron p-8 text-soft-white sm:p-12">
              <Quote className="h-9 w-9 fill-soft-white/15 text-sandstone" aria-hidden />
              <blockquote className="mt-5 font-serif text-2xl leading-snug sm:text-3xl">&ldquo;{first!.quote}&rdquo;</blockquote>
              <figcaption className="mt-6 flex flex-wrap items-center gap-3 text-sm">
                <Stars rating={ratings[0]!} className="[&_svg]:fill-sandstone [&_svg]:text-sandstone" />
                <span className="font-medium">{first!.name}</span>
                {first!.detail && <span className="text-sandstone">{first!.detail}</span>}
              </figcaption>
            </figure>
            {rest.length > 0 && (
              <ul className="grid gap-5">
                {rest.slice(0, 3).map((t, i) => (
                  <li key={i}>
                    <figure className="h-full border border-line bg-parchment p-5">
                      <Stars rating={ratings[i + 1]!} />
                      <blockquote className="mt-3 leading-relaxed text-iron">&ldquo;{t.quote}&rdquo;</blockquote>
                      <figcaption className="mt-3 text-sm font-medium text-charcoal">
                        {t.name}
                        {t.detail && <span className="font-normal text-stone"> · {t.detail}</span>}
                      </figcaption>
                    </figure>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      </section>
    );
  }
  if (design === "marquee") {
    const repeats = Math.ceil(6 / content.items.length);
    const card = (t: TestimonialsContent["items"][number], i: number, copy: number) => (
      <li key={`${copy}-${i}`} aria-hidden={copy > 0 || undefined} className="w-[19rem] shrink-0 px-2.5 sm:w-[24rem]">
        <figure className="h-full border border-line bg-soft-white p-6">
          <Stars rating={ratings[i]!} />
          <blockquote className="mt-3 leading-relaxed text-iron">&ldquo;{t.quote}&rdquo;</blockquote>
          <figcaption className="mt-4 text-sm font-medium text-charcoal">
            {t.name}
            {t.detail && <span className="font-normal text-stone"> · {t.detail}</span>}
          </figcaption>
        </figure>
      </li>
    );
    return (
      <section className="bg-sandstone/35 py-[var(--spacing-section)]">
        <div className="site-container">
          <CenteredHeader title={content.heading} intro={content.intro} />
        </div>
        <div className="marquee">
          <ul className="marquee-track flex items-stretch [--marquee-duration:60s]">
            {Array.from({ length: repeats * 2 }, (_, copy) => content.items.map((t, i) => card(t, i, copy)))}
          </ul>
        </div>
      </section>
    );
  }
  if (design === "masonry") {
    return (
      <section className="site-container py-[var(--spacing-section)]">
        <CenteredHeader title={content.heading} intro={content.intro} />
        <ul className="gap-5 sm:columns-2 lg:columns-3">
          {content.items.map((t, i) => (
            <li key={i} className="mb-5 break-inside-avoid">
              <figure className={`border border-line p-6 ${i % 3 === 1 ? "bg-iron text-soft-white" : "bg-soft-white"}`}>
                <Quote className={`h-6 w-6 ${i % 3 === 1 ? "fill-soft-white/15 text-sandstone" : "fill-bronze/20 text-bronze"}`} aria-hidden />
                <blockquote className={`mt-3 font-serif text-xl leading-snug ${i % 3 === 1 ? "text-soft-white" : "text-charcoal"}`}>&ldquo;{t.quote}&rdquo;</blockquote>
                <figcaption className="mt-4 flex flex-wrap items-center gap-2 text-sm">
                  <Stars rating={ratings[i]!} className={i % 3 === 1 ? "[&_svg]:fill-sandstone [&_svg]:text-sandstone" : ""} />
                  <span className="font-medium">{t.name}</span>
                  {t.detail && <span className={i % 3 === 1 ? "text-sandstone" : "text-stone"}>{t.detail}</span>}
                </figcaption>
              </figure>
            </li>
          ))}
        </ul>
      </section>
    );
  }
  // Minimal list
  return (
    <section className="site-container py-[var(--spacing-section)]">
      <SectionHeader eyebrow="Reviews" title={content.heading} intro={content.intro} />
      <ul className="grid gap-x-12 gap-y-8 md:grid-cols-2">
        {content.items.map((t, i) => (
          <li key={i}>
            <figure className="border-l-2 border-bronze pl-5">
              <blockquote className="font-serif text-xl leading-snug text-charcoal">&ldquo;{t.quote}&rdquo;</blockquote>
              <figcaption className="mt-3 flex flex-wrap items-center gap-3 text-sm">
                <Stars rating={ratings[i]!} />
                <span className="font-medium text-charcoal">{t.name}</span>
                {t.detail && <span className="text-stone">{t.detail}</span>}
              </figcaption>
            </figure>
          </li>
        ))}
      </ul>
    </section>
  );
}
