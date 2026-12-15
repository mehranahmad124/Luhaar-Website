"use client";

import { MessageCircle } from "lucide-react";

/**
 * Floating "Chat on WhatsApp" button (bottom left, clear of Back to top). The message names the
 * page the visitor is on, so staff can see what they were looking at.
 */
export function WhatsAppFloat({ number, businessName }: { number: string; businessName: string }) {
  const open = (e: React.MouseEvent<HTMLAnchorElement>) => {
    const title = document.title.split("|")[0]?.trim() ?? "";
    const text = `Hello ${businessName}, I have a question${title ? ` about "${title}"` : ""}: ${window.location.href}`;
    e.currentTarget.href = `https://wa.me/${number}?text=${encodeURIComponent(text)}`;
  };
  return (
    <a
      href={`https://wa.me/${number}`}
      onClick={open}
      target="_blank"
      rel="noopener noreferrer"
      aria-label="Chat with us on WhatsApp (opens WhatsApp)"
      className="fixed bottom-[max(1rem,env(safe-area-inset-bottom))] left-4 z-20 inline-flex h-12 items-center gap-2 rounded-full bg-[#25D366] px-3.5 text-sm font-medium text-[#0b3d1f] shadow-[0_4px_14px_rgb(0_0_0/0.18)] transition-transform hover:scale-[1.03] max-lg:[html[data-inquiry-bar]_&]:bottom-24 print:hidden"
    >
      <MessageCircle className="h-5 w-5 fill-current text-white" aria-hidden />
      <span className="hidden sm:inline">Chat with us</span>
    </a>
  );
}
