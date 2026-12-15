import Link from "next/link";
import type { PublicPage } from "@/lib/types";
import { cn } from "@/lib/utils";
import { ForgedImage } from "@/components/public/forged-image";
import { Prose } from "@/components/public/prose";
import { VideoPlayer } from "@/components/public/video-player";
import { posterUrl } from "@/lib/media";
import { parseVideo, videoFrameClass } from "@/lib/video";
import type { MediaImage } from "@/lib/types";

/** A section's video (with its image as the cover) or its image. */
function SectionVisual({ media, videoUrl, title, sizes, className }: { media: MediaImage | null; videoUrl?: string; title: string; sizes: string; className?: string }) {
  const video = parseVideo(videoUrl);
  if (video) return <VideoPlayer source={video} title={title} poster={media && !media.isPlaceholder ? posterUrl(media.path) : undefined} className={cn(videoFrameClass(video), className)} />;
  return media ? <ForgedImage image={media} ratio="4/3" sizes={sizes} className={className} /> : null;
}

/** Editorial alternating sections (About, custom pages). */
export function EditorialSections({ page }: { page: PublicPage }) {
  return (
    <div className="site-container space-y-[var(--spacing-section)] pb-[var(--spacing-section)]">
      {page.featured && <ForgedImage image={page.featured} ratio="21/9" sizes="(min-width: 1344px) 1344px, 100vw" priority className="hidden sm:block" />}
      {page.featured && <ForgedImage image={page.featured} ratio="4/3" sizes="100vw" priority className="sm:hidden" />}
      {page.body && <Prose markdown={page.body} className="mx-auto" />}
      {page.sections.map((s, i) => {
        const visual = Boolean(s.media || parseVideo(s.video_url));
        return (
          <section key={i} className={cn("grid items-center gap-8 lg:gap-16", visual && "lg:grid-cols-2")}>
            <div className={cn("max-w-2xl", visual && i % 2 === 1 && "lg:order-2", !visual && "mx-auto w-full border-t border-line pt-10")}>
              {s.heading && <h2 className="heading-title">{s.heading}</h2>}
              <Prose markdown={s.body} className="mt-5" />
            </div>
            <SectionVisual media={s.media} videoUrl={s.video_url} title={s.heading || page.title} sizes="(min-width: 1024px) 45vw, 100vw" />
          </section>
        );
      })}
      {page.gallery.length > 0 && (
        <ul className="grid grid-cols-2 gap-3 md:grid-cols-3">
          {page.gallery.map((g) => (
            <li key={g.id}>
              <ForgedImage image={g} ratio="1/1" sizes="(min-width: 768px) 30vw, 46vw" />
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

/** Numbered process layout (Craftsmanship). */
export function ProcessSections({ page }: { page: PublicPage }) {
  return (
    <div className="site-container pb-[var(--spacing-section)]">
      {page.featured && <ForgedImage image={page.featured} ratio="21/9" sizes="(min-width: 1344px) 1344px, 100vw" priority className="mb-[var(--spacing-section)]" />}
      {page.body && <Prose markdown={page.body} className="mb-16" />}
      <ol className="divide-y divide-line border-y border-line">
        {page.sections.map((s, i) => (
          <li key={i} className="grid gap-6 py-10 md:grid-cols-[6rem_1fr] lg:grid-cols-[6rem_1fr_1fr] lg:gap-12 lg:py-14">
            <p className="font-serif text-4xl text-bronze" aria-hidden>
              {String(i + 1).padStart(2, "0")}
            </p>
            <div>
              <h2 className="font-serif text-[1.9rem] leading-tight text-charcoal">{s.heading}</h2>
              <Prose markdown={s.body} className="mt-4" />
            </div>
            <SectionVisual media={s.media} videoUrl={s.video_url} title={s.heading} sizes="(min-width: 1024px) 35vw, 100vw" className="md:col-start-2 lg:col-start-auto" />
          </li>
        ))}
      </ol>
    </div>
  );
}

export function ContactCta({ title = "Have a question about our work?", text = "We answer every inquiry personally by email." }: { title?: string; text?: string }) {
  return (
    <section className="border-t border-line bg-soft-white">
      <div className="site-container flex flex-col items-start gap-6 py-16 md:flex-row md:items-center md:justify-between">
        <div>
          <h2 className="heading-title">{title}</h2>
          <p className="mt-2 text-stone">{text}</p>
        </div>
        <div className="flex flex-wrap gap-3">
          <Link href="/contact" className="btn-primary">
            Get in Touch
          </Link>
          <Link href="/collections" className="btn-outline">
            Explore Collections
          </Link>
        </div>
      </div>
    </section>
  );
}
