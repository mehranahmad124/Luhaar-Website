"use client";

import Image from "next/image";
import { useCallback, useEffect, useRef, useState } from "react";
import { ChevronLeft, ChevronRight, X, ZoomIn } from "lucide-react";
import { mediaUrl, objectPosition } from "@/lib/media";
import type { MediaImage } from "@/lib/types";
import { cn } from "@/lib/utils";

/**
 * Horizontal swipe on touch screens. Returns handlers for the element and a check that tells a
 * click handler to ignore the tap that ended a swipe.
 */
function useSwipe(onSwipe: (direction: 1 | -1) => void) {
  const start = useRef<{ x: number; y: number } | null>(null);
  const swiped = useRef(false);
  return {
    handlers: {
      onTouchStart: (e: React.TouchEvent) => {
        const t = e.touches[0];
        start.current = t && e.touches.length === 1 ? { x: t.clientX, y: t.clientY } : null;
        swiped.current = false;
      },
      onTouchEnd: (e: React.TouchEvent) => {
        const s = start.current;
        const t = e.changedTouches[0];
        start.current = null;
        if (!s || !t) return;
        const dx = t.clientX - s.x;
        const dy = t.clientY - s.y;
        if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy) * 1.5) {
          swiped.current = true;
          onSwipe(dx < 0 ? 1 : -1);
        }
      },
    },
    /** True once, right after a swipe, so the click that follows it is ignored. */
    consumeSwipe: () => {
      const was = swiped.current;
      swiped.current = false;
      return was;
    },
  };
}

export function ProductGallery({ images, productName }: { images: MediaImage[]; productName: string }) {
  const [index, setIndex] = useState(0);
  const [zoomed, setZoomed] = useState(false);
  const [origin, setOrigin] = useState("50% 50%");
  const dialogRef = useRef<HTMLDialogElement>(null);
  const current = images[index];

  const go = useCallback((delta: number) => {
    setZoomed(false);
    setIndex((i) => (i + delta + images.length) % images.length);
  }, [images.length]);

  const many = images.length > 1;
  const mainSwipe = useSwipe((d) => many && go(d));
  // In the viewer a swipe changes image only when not zoomed in (then a drag is for looking around).
  const viewerSwipe = useSwipe((d) => many && !zoomed && go(d));

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    const onKey = (e: KeyboardEvent) => {
      if (!dialog.open) return;
      if (e.key === "ArrowRight") go(1);
      if (e.key === "ArrowLeft") go(-1);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [go]);

  if (!current) {
    return (
      <div className="grid aspect-[4/5] place-items-center border border-line bg-sandstone/40">
        <span className="text-xs tracking-[0.16em] text-stone uppercase">Photographs coming soon</span>
      </div>
    );
  }

  const open = () => {
    setZoomed(false);
    dialogRef.current?.showModal();
  };

  return (
    <div className="md:sticky md:top-24 lg:top-28">
      <div className="relative border border-line bg-soft-white">
        <button
          type="button"
          {...mainSwipe.handlers}
          onClick={() => !mainSwipe.consumeSwipe() && open()}
          className="group relative block aspect-[4/5] w-full cursor-zoom-in touch-pan-y overflow-hidden"
          aria-label={`Enlarge image ${index + 1} of ${images.length}`}
        >
          <Image
            src={mediaUrl(current.path)}
            alt={current.alt || productName}
            fill
            priority={index === 0}
            fetchPriority={index === 0 ? "high" : undefined}
            sizes="(min-width: 768px) 50vw, 100vw"
            unoptimized={current.path.endsWith(".svg")}
            className="object-cover"
            style={{ objectPosition: objectPosition(current) }}
          />
          <span className="absolute right-3 bottom-3 grid h-10 w-10 place-items-center rounded-full print:hidden bg-soft-white/90 text-charcoal opacity-80 transition-opacity group-hover:opacity-100">
            <ZoomIn className="h-4 w-4" aria-hidden />
          </span>
        </button>
        {many && (
          <span aria-hidden className="absolute bottom-3 left-3 bg-charcoal/75 px-2 py-0.5 text-[0.7rem] font-medium tracking-wide text-soft-white tabular-nums lg:hidden print:hidden">
            {index + 1} / {images.length}
          </span>
        )}
        {current.isPlaceholder && (
          <span className="absolute top-3 left-3 bg-charcoal/80 px-2 py-0.5 text-[0.65rem] font-semibold tracking-[0.12em] text-soft-white uppercase">Placeholder</span>
        )}
      </div>

      {images.length > 1 && (
        <ul className="mt-3 grid grid-cols-5 gap-2 print:hidden" aria-label="Product images">
          {images.map((img, i) => (
            <li key={img.id}>
              <button
                type="button"
                onClick={() => setIndex(i)}
                aria-label={`Show image ${i + 1}`}
                aria-current={i === index ? "true" : undefined}
                className={cn("relative block aspect-square w-full overflow-hidden border bg-soft-white transition-colors", i === index ? "border-iron" : "border-line hover:border-stone")}
              >
                <Image src={mediaUrl(img.path)} alt="" fill sizes="120px" unoptimized={img.path.endsWith(".svg")} className="object-cover" style={{ objectPosition: objectPosition(img) }} />
              </button>
            </li>
          ))}
        </ul>
      )}

      <dialog
        ref={dialogRef}
        aria-label={`${productName} — image viewer`}
        className="m-0 h-dvh max-h-none w-screen max-w-none bg-charcoal/97 p-0 text-soft-white backdrop:bg-charcoal/80"
        onClose={() => setZoomed(false)}
      >
        <div className="flex h-full flex-col">
          <div className="flex items-center justify-between px-4 py-3 text-sm">
            <span aria-live="polite">
              {index + 1} / {images.length}
            </span>
            <button type="button" onClick={() => dialogRef.current?.close()} className="grid h-11 w-11 place-items-center rounded-full hover:bg-soft-white/10" aria-label="Close image viewer">
              <X className="h-5 w-5" aria-hidden />
            </button>
          </div>
          <div className="relative flex-1 overflow-hidden">
            <button
              type="button"
              className={cn("relative block h-full w-full", zoomed ? "cursor-zoom-out" : "cursor-zoom-in")}
              aria-label={zoomed ? "Zoom out" : "Zoom in"}
              {...viewerSwipe.handlers}
              onClick={(e) => {
                if (viewerSwipe.consumeSwipe()) return;
                const rect = e.currentTarget.getBoundingClientRect();
                setOrigin(`${((e.clientX - rect.left) / rect.width) * 100}% ${((e.clientY - rect.top) / rect.height) * 100}%`);
                setZoomed((z) => !z);
              }}
              onMouseMove={(e) => {
                if (!zoomed) return;
                const rect = e.currentTarget.getBoundingClientRect();
                setOrigin(`${((e.clientX - rect.left) / rect.width) * 100}% ${((e.clientY - rect.top) / rect.height) * 100}%`);
              }}
            >
              <Image
                src={mediaUrl(current.path)}
                alt={current.alt || productName}
                fill
                sizes="100vw"
                quality={90}
                unoptimized={current.path.endsWith(".svg")}
                className="object-contain transition-transform duration-200"
                style={{ transform: zoomed ? "scale(2.2)" : "none", transformOrigin: origin }}
              />
            </button>
            {images.length > 1 && (
              <>
                <button type="button" onClick={() => go(-1)} className="absolute top-1/2 left-3 grid h-12 w-12 -translate-y-1/2 place-items-center rounded-full bg-charcoal/70 hover:bg-charcoal" aria-label="Previous image">
                  <ChevronLeft className="h-5 w-5" aria-hidden />
                </button>
                <button type="button" onClick={() => go(1)} className="absolute top-1/2 right-3 grid h-12 w-12 -translate-y-1/2 place-items-center rounded-full bg-charcoal/70 hover:bg-charcoal" aria-label="Next image">
                  <ChevronRight className="h-5 w-5" aria-hidden />
                </button>
              </>
            )}
          </div>
          {current.alt && <p className="px-4 py-3 text-center text-sm text-sandstone">{current.alt}</p>}
        </div>
      </dialog>
    </div>
  );
}
