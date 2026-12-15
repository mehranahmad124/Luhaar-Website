import Image from "next/image";
import Link from "next/link";
import { mediaUrl } from "@/lib/media";
import type { MediaImage } from "@/lib/types";
import { cn } from "@/lib/utils";

/** Logo (when uploaded in settings, otherwise a small anvil mark) followed by the business name. */
export function Wordmark({ name, logo, className, light }: { name: string; logo: MediaImage | null; className?: string; light?: boolean }) {
  return (
    <Link href="/" className={cn("inline-flex min-w-0 items-center", light && logo ? "gap-3 sm:gap-4 lg:gap-3 xl:gap-4" : "gap-2 min-[360px]:gap-2.5 sm:gap-3", className)} aria-label={`${name} — home`}>
      {logo ? (
        <Image
          src={mediaUrl(logo.path)}
          alt=""
          width={logo.width ?? 160}
          height={logo.height ?? 48}
          className={cn("w-auto shrink-0", light ? "h-24 sm:h-28 lg:h-24 xl:h-28" : "h-11 min-[360px]:h-14 lg:h-16 xl:h-[4.5rem]")}
          unoptimized={logo.path.endsWith(".svg")}
          priority
        />
      ) : (
        <svg aria-hidden viewBox="0 0 32 32" className={cn("h-7 w-7 shrink-0", light ? "text-sandstone" : "text-bronze")}>
          <path fill="currentColor" d="M5 11h17.5c2.3 0 4.5-1.2 5.5-3.2V11c0 1.7-1.3 3-3 3h-3.2l-1.1 4h1.3v2.5H10.5V18h1.3l-1-4H5z" />
          <rect x="9" y="23" width="14" height="2.6" rx="0.6" fill="currentColor" />
        </svg>
      )}
      <span
        className={cn(
          "truncate font-serif leading-none font-semibold tracking-[0.04em]",
          !logo ? "text-[1.45rem]" : light ? "text-[2.25rem] sm:text-[2.75rem] lg:text-[2rem] xl:text-[2.75rem]" : "text-[1.15rem] min-[360px]:text-[1.3rem] sm:text-[1.5rem] lg:text-[1.4rem] xl:text-[1.65rem]",
          light ? "text-soft-white" : "text-charcoal",
        )}
      >
        {name}
      </span>
    </Link>
  );
}
