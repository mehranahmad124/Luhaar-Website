import type { Metadata } from "next";
import { notFound, permanentRedirect, redirect } from "next/navigation";
import { findRedirect, getCustomPage, getSettings } from "@/lib/data/public";
import { buildMetadata, notFoundMetadata } from "@/lib/seo/metadata";
import { RESERVED_SLUGS } from "@/lib/urls";
import { ContactCta, EditorialSections } from "@/components/public/page-content";
import { PageIntro } from "@/components/public/page-intro";

/**
 * Administrator-created informational pages (e.g. /shipping-information or /guides/ring-sizes),
 * plus redirect handling for any URL that no longer exists.
 */
type Params = Promise<{ slug: string[] }>;
export const revalidate = 900;

/** Rendered on first request, then cached and revalidated (ISR); nothing is prebuilt. */
export async function generateStaticParams() {
  return [];
}

function toSlug(parts: string[]): string | null {
  const slug = parts.map((p) => decodeURIComponent(p).toLowerCase()).join("/");
  if (!/^[a-z0-9]+(-[a-z0-9]+)*(\/[a-z0-9]+(-[a-z0-9]+)*)*$/.test(slug)) return null;
  if (RESERVED_SLUGS.has(parts[0]!)) return null;
  return slug;
}

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const { slug } = await params;
  const s = toSlug(slug);
  const [settings, page] = await Promise.all([getSettings(), s ? getCustomPage(s) : null]);
  if (!page) return notFoundMetadata(settings);
  return buildMetadata({
    settings,
    title: page.seoTitle || page.title,
    description: page.seoDescription || page.excerpt,
    path: `/${page.slug}`,
    image: page.seoImage ?? page.featured,
    noindex: page.noindex,
  });
}

export default async function CustomPage({ params }: { params: Params }) {
  const { slug } = await params;
  const s = toSlug(slug);
  const page = s ? await getCustomPage(s) : null;
  if (!page) {
    const target = await findRedirect(`/${slug.join("/")}`);
    if (target) {
      if (target.status === 301 || target.status === 308) permanentRedirect(target.destination);
      redirect(target.destination);
    }
    notFound();
  }
  return (
    <>
      <PageIntro title={page.title} intro={page.excerpt} crumbs={[{ name: page.title, href: `/${page.slug}` }]} />
      <EditorialSections page={page} />
      <ContactCta />
    </>
  );
}
