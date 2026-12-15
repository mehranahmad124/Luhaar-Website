"use client";

import Image, { type ImageProps } from "next/image";
import { useState } from "react";
import { cn } from "@/lib/utils";

/**
 * next/image with a small spinner in the middle of its box until the photo has loaded.
 * Use it inside a positioned box (it is meant for `fill` images). Give it `key={src}`
 * when the same slot switches photos, so the spinner shows again for the new one.
 */
export function LoadingImage({ alt, className, onLoad, onError, light, ...props }: ImageProps & { /** White spinner, for dark backgrounds. */ light?: boolean }) {
  const [loaded, setLoaded] = useState(false);
  return (
    <>
      {!loaded && (
        <span className="pointer-events-none absolute inset-0 grid place-items-center print:hidden" role="status" aria-label="Loading image">
          <span className={cn("h-6 w-6 rounded-full border-2 motion-safe:animate-spin", light ? "border-white/30 border-t-white" : "border-stone/30 border-t-iron")} />
        </span>
      )}
      <Image
        {...props}
        alt={alt}
        // Fade in; keeps any transform transition (hover zoom) the caller set.
        className={cn("duration-300", className, "transition-[opacity,transform]", loaded ? "opacity-100" : "opacity-0")}
        onLoad={(e) => {
          setLoaded(true);
          onLoad?.(e);
        }}
        onError={(e) => {
          setLoaded(true);
          onError?.(e);
        }}
      />
    </>
  );
}
