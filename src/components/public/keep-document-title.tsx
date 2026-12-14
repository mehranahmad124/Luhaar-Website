"use client";

import { useEffect } from "react";

/**
 * Keeps the tab title for pages rendered by a not-found boundary. The server sends the right
 * <title>, but after hydration Next restores the layout's default title; this puts it back.
 */
export function KeepDocumentTitle({ title }: { title: string }) {
  useEffect(() => {
    // Only while this URL is showing, so the next page's title is never overwritten.
    const href = window.location.href;
    const apply = () => {
      if (window.location.href === href && document.title !== title) document.title = title;
    };
    apply();
    const observer = new MutationObserver(apply);
    observer.observe(document.head, { childList: true, subtree: true, characterData: true });
    return () => observer.disconnect();
  }, [title]);
  return null;
}
