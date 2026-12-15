import Image from "next/image";
import { mediaUrl, objectPosition } from "@/lib/media";
import type { MediaImage } from "@/lib/types";
import { cn } from "@/lib/utils";

interface Props {
  image: MediaImage | null;
  sizes: string;
  /** Aspect ratio box, e.g. "4/5". The image covers the box using its focal point. */
  ratio: string;
  priority?: boolean;
  /** Load straight away even when off screen (pages meant for printing). */
  eager?: boolean;
  className?: string;
  imgClassName?: string;
  fallbackLabel?: string;
  /**
   * "cover" (default) fills the box and may crop. "contain" shows the whole photo and fills
   * the spare space with a soft blurred copy of it, for product photos that must not be cut.
   */
  fit?: "cover" | "contain";
}

/**
 * Responsive, lazy-loaded image inside a fixed aspect-ratio box (no layout shift).
 * Placeholder images are visibly labelled so they are never mistaken for real products.
 */
export function ForgedImage({ image, sizes, ratio, priority, eager, className, imgClassName, fallbackLabel = "Image coming soon", fit = "cover" }: Props) {
  const contain = fit === "contain";
  return (
    <div className={cn("relative overflow-hidden bg-sandstone/50", className)} style={{ aspectRatio: ratio }}>
      {image ? (
        <>
          {contain && (
            <Image src={mediaUrl(image.path)} alt="" aria-hidden fill sizes={sizes} unoptimized={image.path.endsWith(".svg")} className="scale-110 object-cover opacity-60 blur-2xl" />
          )}
          <Image
            src={mediaUrl(image.path)}
            alt={image.alt}
            fill
            sizes={sizes}
            priority={priority}
            loading={eager && !priority ? "eager" : undefined}
            fetchPriority={priority ? "high" : undefined}
            unoptimized={image.path.endsWith(".svg")}
            className={cn(contain ? "object-contain" : "object-cover", imgClassName)}
            style={contain ? undefined : { objectPosition: objectPosition(image) }}
          />
          {image.isPlaceholder && (
            <span className="absolute top-2 left-2 rounded-sm bg-charcoal/80 px-2 py-0.5 text-[0.65rem] font-semibold tracking-[0.12em] text-soft-white uppercase">
              Placeholder
            </span>
          )}
        </>
      ) : (
        <div className="absolute inset-0 grid place-items-center">
          <span className="text-xs tracking-[0.16em] text-stone uppercase">{fallbackLabel}</span>
        </div>
      )}
    </div>
  );
}
