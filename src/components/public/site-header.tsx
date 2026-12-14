import Link from "next/link";
import { Search } from "lucide-react";
import type { MediaImage, NavItem } from "@/lib/types";
import { DesktopNav } from "@/components/public/desktop-nav";
import { InquiryListLink } from "@/components/public/inquiry-list-button";
import { MobileMenu } from "@/components/public/mobile-menu";
import { Wordmark } from "@/components/public/wordmark";

export function SiteHeader({ name, logo, items }: { name: string; logo: MediaImage | null; items: NavItem[] }) {
  return (
    <header className="sticky top-0 z-40 border-b border-line/80 bg-parchment/95 backdrop-blur-[2px] supports-[backdrop-filter]:bg-parchment/88">
      <div className="site-container flex h-[4.5rem] items-center justify-between gap-3 sm:gap-4 lg:h-24 lg:gap-3 xl:gap-6">
        <Wordmark name={name} logo={logo} />
        <DesktopNav items={items} />
        <div className="flex items-center gap-1.5 sm:gap-3 lg:gap-2 xl:gap-3">
          <Link
            href="/search"
            className="grid h-11 w-11 place-items-center rounded-full text-iron transition-colors hover:bg-sandstone/60"
            aria-label="Search the catalogue"
          >
            <Search className="h-[1.15rem] w-[1.15rem]" aria-hidden />
          </Link>
          <InquiryListLink />
          <Link href="/contact" className="btn-primary hidden min-h-10 px-5 sm:inline-flex lg:px-4 xl:px-5">
            Inquire
          </Link>
          <MobileMenu items={items} />
        </div>
      </div>
    </header>
  );
}
