import Link from "next/link";
import type { MediaImage, NavItem } from "@/lib/types";
import { DesktopNav } from "@/components/public/desktop-nav";
import { SearchLauncher } from "@/components/public/search-launcher";
import { InquiryListLink } from "@/components/public/inquiry-list-button";
import { MobileMenu } from "@/components/public/mobile-menu";
import { Wordmark } from "@/components/public/wordmark";

export function SiteHeader({ name, logo, items }: { name: string; logo: MediaImage | null; items: NavItem[] }) {
  return (
    <header className="sticky top-0 z-40 print:hidden border-b border-line/80 bg-parchment/95 backdrop-blur-[2px] supports-[backdrop-filter]:bg-parchment/88">
      <div className="site-container flex h-[4.5rem] items-center justify-between gap-2 min-[360px]:gap-3 sm:gap-4 lg:h-24 lg:gap-2 xl:gap-6">
        <Wordmark name={name} logo={logo} />
        <DesktopNav items={items} />
        <div className="flex items-center gap-1.5 sm:gap-3 lg:gap-2 xl:gap-3">
          <SearchLauncher />
          <InquiryListLink />
          <Link href="/contact" className="btn-primary hidden min-h-10 px-5 sm:inline-flex lg:px-3.5 xl:px-5">
            Inquire
          </Link>
          <MobileMenu items={items} />
        </div>
      </div>
    </header>
  );
}
