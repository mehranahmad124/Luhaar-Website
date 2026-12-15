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
import { ProductGrid } from "@/components/public/product-card";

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
export function HeroSection({ content, media }: { content: HeroContent; media: Media }) {
  const desktop = content.desktop_media_id ? media[content.desktop_media_id] : undefined;
  const mobile = (content.mobile_media_id ? media[content.mobile_media_id] : undefined) ?? desktop;
  const placeholder = desktop?.isPlaceholder || mobile?.isPlaceholder;
  const bgSource = parseVideo(content.background_video_url);
  const backgroundVideo = bgSource ? backgroundVideoSrc(bgSource) : null;

  if (content.text_below_image) return <HeroTextBelow content={content} desktop={desktop} mobile={mobile} />;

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
export function CollectionsSection({ content, categories }: { content: CollectionsContent; categories: CategorySummary[] }) {
  const chosen = content.category_ids.length
    ? content.category_ids.map((id) => categories.find((c) => c.id === id)).filter((c): c is CategorySummary => Boolean(c))
    : categories.filter((c) => c.isFeatured && !c.parentId).slice(0, 6);
  if (chosen.length === 0) return null;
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
export function IntroductionSection({ content, media }: { content: IntroductionContent; media: Media }) {
  const image = content.media_id ? media[content.media_id] : undefined;
  const video = parseVideo(content.video_url);
  return (
    <section className="border-y border-line bg-soft-white">
      <div className="site-container grid items-center gap-10 py-[var(--spacing-section)] lg:grid-cols-2 lg:gap-20">
        <div className="max-w-xl">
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
          image && <ForgedImage image={image} ratio="4/3" sizes="(min-width: 1024px) 45vw, 100vw" />
        )}
      </div>
    </section>
  );
}

/* 4 ─ Featured products ──────────────────────────────────────────────── */
export function FeaturedProductsSection({ content, products }: { content: FeaturedProductsContent; products: ProductCard[] }) {
  if (products.length === 0) return null;
  return (
    <section className="site-container py-[var(--spacing-section)]">
      <SectionHeader title={content.heading} intro={content.intro} action={{ label: "View the catalogue", href: "/collections" }} />
      <ProductGrid products={products} />
    </section>
  );
}

/* 5 ─ Craftsmanship ──────────────────────────────────────────────────── */
export function CraftsmanshipSection({ content, media }: { content: CraftsmanshipContent; media: Media }) {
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
export function CustomForgingSection({ content, media }: { content: CustomForgingContent; media: Media }) {
  const image = content.media_id ? media[content.media_id] : undefined;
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

export function HighlightsSection({ content }: { content: HighlightsContent }) {
  if (content.items.length === 0) return null;
  const cols = content.items.length >= 4 ? "lg:grid-cols-4" : content.items.length === 3 ? "lg:grid-cols-3" : "lg:grid-cols-2";
  return (
    <section aria-label="Why buy from us" className="bg-sandstone/45">
      <ul className={`site-container grid grid-cols-2 gap-y-8 py-10 md:py-12 ${cols}`}>
        {content.items.map((item, i) => {
          const Icon = HIGHLIGHT_ICON[item.icon] ?? Star;
          return (
            <li key={i} className={`flex flex-col items-center px-3 text-center sm:px-6 lg:flex-row lg:items-start lg:gap-4 lg:text-left ${i > 0 ? "lg:border-l lg:border-bronze/25" : ""}`}>
              <span className="grid h-14 w-14 shrink-0 place-items-center rounded-full bg-soft-white text-bronze-strong shadow-[0_2px_10px_rgb(0_0_0/0.06)] ring-1 ring-bronze/20">
                <Icon className="h-6 w-6" strokeWidth={1.6} aria-hidden />
              </span>
              <div className="mt-3 min-w-0 lg:mt-1">
                <p className="font-serif text-lg leading-snug text-charcoal">{item.title}</p>
                {item.body && <p className="mt-1 text-sm leading-relaxed text-stone">{item.body}</p>}
              </div>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

/* 8 ─ New arrivals ───────────────────────────────────────────────────── */
export function NewArrivalsSection({ content, products }: { content: NewArrivalsContent; products: ProductCard[] }) {
  if (products.length === 0) return null;
  return (
    <section className="site-container py-[var(--spacing-section)]">
      <CenteredHeader eyebrow="Just forged" title={content.heading} intro={content.intro} />
      <ProductGrid products={products} />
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

export function TestimonialsSection({ content }: { content: TestimonialsContent }) {
  if (content.items.length === 0) return null;
  const ratings = content.items.map((t) => Math.min(5, Math.max(1, Math.round(t.rating ?? 5))));
  const average = ratings.reduce((a, b) => a + b, 0) / ratings.length;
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
export function CtaBannerSection({ content, media }: { content: CtaBannerContent; media: Media }) {
  const image = content.media_id ? media[content.media_id] : undefined;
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
