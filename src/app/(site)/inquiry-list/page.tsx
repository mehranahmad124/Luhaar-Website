import type { Metadata } from "next";
import { getProductBySlug, getSettings } from "@/lib/data/public";
import { parseSharedPieces } from "@/lib/inquiry-list";
import { buildMetadata } from "@/lib/seo/metadata";
import { firstParam } from "@/lib/utils";
import { PageIntro } from "@/components/public/page-intro";
import { InquiryListView } from "@/components/public/inquiry-list-view";
import { inquiryItemFor } from "@/components/public/product-card";

export async function generateMetadata(): Promise<Metadata> {
  const settings = await getSettings();
  // Personal to each visitor's browser, so never indexed.
  return buildMetadata({ settings, title: "Inquiry List", description: "Pieces you have saved to ask about together.", path: "/inquiry-list", noindex: true });
}

export default async function InquiryListPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const sp = await searchParams;
  const slugs = parseSharedPieces(firstParam(sp.pieces));
  // Looked up again rather than trusting names in the link; unpublished or unknown pieces drop out.
  const shared = (await Promise.all(slugs.map((s) => getProductBySlug(s)))).filter((p) => p !== null).map(inquiryItemFor);

  return (
    <>
      <PageIntro
        title="Your inquiry list"
        eyebrow="Inquiry"
        intro="Pieces you have saved while browsing. Send one inquiry about all of them: no account, cart or payment involved."
        crumbs={[{ name: "Inquiry list", href: "/inquiry-list" }]}
      />
      <div className="site-container pb-[var(--spacing-section)]">
        <InquiryListView shared={slugs.length ? shared : undefined} />
      </div>
    </>
  );
}
