"use client";

import { useEffect, useRef, useState } from "react";
import { Pause, Play } from "lucide-react";
import { VIDEO_PROVIDER_NAMES, type VideoSource } from "@/lib/video";
import { cn } from "@/lib/utils";

/**
 * A video that loads nothing from the video site until the visitor presses play: no third-party
 * scripts or cookies before that. Embedded players (YouTube, Vimeo, social media, Google Drive)
 * open in an iframe; video files play in the browser's own player.
 */
export function VideoPlayer({ source, title, poster, className, fit = "cover" }: { source: VideoSource; title: string; poster?: string; className?: string; fit?: "cover" | "contain" }) {
  const [playing, setPlaying] = useState(false);
  const image = poster || source.poster;
  const provider = VIDEO_PROVIDER_NAMES[source.provider];

  if (playing && source.kind === "file") {
    return (
      <div className={cn("relative overflow-hidden bg-charcoal", className)}>
        <video src={source.src} poster={image ?? undefined} controls autoPlay playsInline preload="auto" className="absolute inset-0 h-full w-full object-contain" aria-label={title} />
      </div>
    );
  }
  if (playing && source.kind === "embed") {
    return (
      <div className={cn("relative overflow-hidden bg-charcoal", className)}>
        <iframe
          src={source.embedUrl}
          title={title}
          allow="accelerometer; autoplay; clipboard-write; encrypted-media; fullscreen; gyroscope; picture-in-picture; web-share"
          allowFullScreen
          referrerPolicy="strict-origin-when-cross-origin"
          className="absolute inset-0 h-full w-full border-0"
        />
      </div>
    );
  }

  return (
    <button type="button" onClick={() => setPlaying(true)} className={cn("group relative block w-full overflow-hidden bg-charcoal text-left", className)} aria-label={`Play video: ${title}`}>
      {image ? (
        // A plain img: the video site already serves the still at a suitable size.
        // eslint-disable-next-line @next/next/no-img-element
        <img src={image} alt="" loading="lazy" decoding="async" className={cn("absolute inset-0 h-full w-full opacity-90 transition-opacity group-hover:opacity-100", fit === "cover" ? "object-cover" : "object-contain")} />
      ) : (
        <span aria-hidden className="absolute inset-0 bg-[radial-gradient(circle_at_50%_40%,rgba(148,115,77,0.35),transparent_65%)]" />
      )}
      <span aria-hidden className="absolute inset-0 bg-gradient-to-t from-charcoal/45 to-transparent" />
      <span aria-hidden className="absolute top-1/2 left-1/2 grid h-16 w-16 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full bg-soft-white/95 text-charcoal shadow-lg transition-transform group-hover:scale-105 sm:h-20 sm:w-20">
        <Play className="ml-1 h-7 w-7 fill-current sm:h-8 sm:w-8" />
      </span>
      <span aria-hidden className="absolute bottom-3 left-3 bg-charcoal/75 px-2 py-0.5 text-[0.7rem] font-medium tracking-wide text-soft-white">
        {source.kind === "embed" ? `Video · ${provider}` : "Video"}
      </span>
    </button>
  );
}

/**
 * Muted, looping background video (homepage hero). Not shown to visitors who ask for reduced
 * motion or on Save-Data connections; the image underneath stays visible until it plays. A
 * button pauses it (WCAG 2.2.2).
 */
export function BackgroundVideo({ src, className }: { src: string; className?: string }) {
  const ref = useRef<HTMLVideoElement>(null);
  const [allowed, setAllowed] = useState(false);
  const [ready, setReady] = useState(false);
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const saveData = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData;
    if (!reduce && !saveData) setAllowed(true);
  }, []);

  if (!allowed) return null;

  const toggle = () => {
    const v = ref.current;
    if (!v) return;
    if (v.paused) {
      void v.play();
      setPaused(false);
    } else {
      v.pause();
      setPaused(true);
    }
  };

  return (
    <>
      <video
        ref={ref}
        src={src}
        autoPlay
        muted
        loop
        playsInline
        preload="auto"
        aria-hidden
        tabIndex={-1}
        onPlaying={() => setReady(true)}
        className={cn("absolute inset-0 h-full w-full object-cover transition-opacity duration-700", ready ? "opacity-100" : "opacity-0", className)}
      />
      {ready && (
        <button type="button" onClick={toggle} className="absolute top-3 left-3 z-10 grid h-10 w-10 place-items-center rounded-full bg-charcoal/60 text-soft-white hover:bg-charcoal/80" aria-label={paused ? "Play background video" : "Pause background video"}>
          {paused ? <Play className="ml-0.5 h-4 w-4 fill-current" aria-hidden /> : <Pause className="h-4 w-4 fill-current" aria-hidden />}
        </button>
      )}
    </>
  );
}
