import type { Metadata } from "next";
import { getSettings } from "@/lib/data/public";
import { buildMetadata } from "@/lib/seo/metadata";
import { PageIntro } from "@/components/public/page-intro";
import { InquiryListView } from "@/components/public/inquiry-list-view";

export async function generateMetadata(): Promise<Metadata> {
  const settings = await getSettings();
  // Personal to each visitor's browser, so never indexed.
  return buildMetadata({ settings, title: "Inquiry List", description: "Pieces you have saved to ask about together.", path: "/inquiry-list", noindex: true });
}

export default function InquiryListPage() {
  return (
    <>
      <PageIntro
        title="Your inquiry list"
        eyebrow="Inquiry"
        intro="Pieces you have saved while browsing. Send one inquiry about all of them: no account, cart or payment involved."
        crumbs={[{ name: "Inquiry list", href: "/inquiry-list" }]}
      />
      <div className="site-container pb-[var(--spacing-section)]">
        <InquiryListView />
      </div>
    </>
  );
}
