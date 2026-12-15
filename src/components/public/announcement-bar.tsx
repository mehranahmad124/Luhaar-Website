"use client";

import Link from "next/link";
import { X } from "lucide-react";
import { ANNOUNCEMENT_KEY } from "@/lib/announcement";

/** Message strip above the header. Closing it is remembered until the message changes. */
export function AnnouncementBar({ id, text, linkLabel, linkHref }: { id: string; text: string; linkLabel?: string; linkHref?: string }) {
  const close = () => {
    try {
      localStorage.setItem(ANNOUNCEMENT_KEY, id);
    } catch {
      // Private mode: it simply closes for this visit.
    }
    document.documentElement.setAttribute("data-announcement-closed", "");
  };
  const external = linkHref?.startsWith("http");

  return (
    <div role="region" aria-label="Announcement" className="announcement-bar relative bg-iron text-sandstone print:hidden">
      <div className="site-container flex min-h-10 items-center justify-center gap-x-3 py-1.5 pr-10 text-center text-[0.8rem] leading-snug sm:text-sm">
        <p>
          {text}
          {linkLabel && linkHref && (
            <>
              {" "}
              {external ? (
                <a href={linkHref} target="_blank" rel="noopener noreferrer" className="ml-1 font-medium whitespace-nowrap text-soft-white underline underline-offset-4 hover:text-parchment">
                  {linkLabel} →
                </a>
              ) : (
                <Link href={linkHref} className="ml-1 font-medium whitespace-nowrap text-soft-white underline underline-offset-4 hover:text-parchment">
                  {linkLabel} →
                </Link>
              )}
            </>
          )}
        </p>
      </div>
      <button type="button" onClick={close} className="absolute top-1/2 right-1 grid h-10 w-10 -translate-y-1/2 place-items-center text-sandstone hover:text-soft-white" aria-label="Close announcement">
        <X className="h-4 w-4" aria-hidden />
      </button>
    </div>
  );
}
