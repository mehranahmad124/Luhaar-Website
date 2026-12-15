/**
 * Videos are stored as a link and never uploaded to this site (safe on the server and in the browser).
 * Supported:
 *  - video sites and social media, played in their own embedded player: YouTube (also Shorts),
 *    Vimeo, Facebook (videos, Reels, Watch, fb.watch), Instagram (Reels and posts), TikTok,
 *    Dailymotion and Google Drive (shared "Anyone with the link");
 *  - video files: Cloudinary video links and any direct https link to a file (.mp4, .webm, .mov…),
 *    played in the browser's own player.
 */
export type VideoProvider = "youtube" | "vimeo" | "facebook" | "instagram" | "tiktok" | "dailymotion" | "drive" | "cloudinary" | "file";

export type VideoSource =
  | { kind: "embed"; provider: Exclude<VideoProvider, "cloudinary" | "file">; url: string; embedUrl: string; poster: string | null; vertical: boolean }
  | { kind: "file"; provider: "cloudinary" | "file"; url: string; src: string; poster: string | null; vertical: boolean };

export const VIDEO_URL_MAX = 500;

export const VIDEO_PROVIDER_NAMES: Record<VideoProvider, string> = {
  youtube: "YouTube",
  vimeo: "Vimeo",
  facebook: "Facebook",
  instagram: "Instagram",
  tiktok: "TikTok",
  dailymotion: "Dailymotion",
  drive: "Google Drive",
  cloudinary: "Cloudinary",
  file: "Video file",
};

/** Shown to staff when a link is not recognised. */
export const SUPPORTED_VIDEO_LINKS =
  "Paste a link from YouTube, Vimeo, Facebook, Instagram, TikTok, Dailymotion or Google Drive, a Cloudinary video link, or a direct link to a video file (.mp4, .webm, .mov).";

const YOUTUBE_ID = /^[A-Za-z0-9_-]{11}$/;
const CLOUDINARY_VIDEO = /^https:\/\/res\.cloudinary\.com\/[a-z0-9_-]+\/video\/upload\/(.+)$/i;
const VIDEO_FILE = /\.(mp4|m4v|webm|mov|ogv|ogg)$/i;

const host = (u: URL) => u.hostname.toLowerCase().replace(/^(www|m|mobile|web|music)\./, "");

function youtube(u: URL): VideoSource | null {
  const h = host(u);
  let id: string | null = null;
  let shorts = false;
  if (h === "youtu.be") id = u.pathname.split("/")[1] ?? null;
  else if (h === "youtube.com" || h === "youtube-nocookie.com") {
    if (u.pathname === "/watch") id = u.searchParams.get("v");
    else {
      const m = /^\/(shorts|embed|live|v)\/([^/?#]+)/.exec(u.pathname);
      id = m?.[2] ?? null;
      shorts = m?.[1] === "shorts";
    }
  }
  if (!id || !YOUTUBE_ID.test(id)) return null;
  const start = youtubeStart(u);
  const params = new URLSearchParams({ autoplay: "1", rel: "0", modestbranding: "1", playsinline: "1", ...(start > 0 && { start: String(start) }) });
  return { kind: "embed", provider: "youtube", url: u.href, embedUrl: `https://www.youtube-nocookie.com/embed/${id}?${params}`, poster: `https://i.ytimg.com/vi/${id}/hqdefault.jpg`, vertical: shorts };
}

/** Start time from a YouTube link (?t=90, ?t=1m30s or ?start=90), in seconds. */
function youtubeStart(u: URL): number {
  const raw = u.searchParams.get("t") ?? u.searchParams.get("start") ?? "";
  if (/^\d+s?$/.test(raw)) return Number.parseInt(raw, 10);
  const m = /^(?:(\d+)h)?(?:(\d+)m)?(?:(\d+)s)?$/.exec(raw);
  return m && raw ? Number(m[1] ?? 0) * 3600 + Number(m[2] ?? 0) * 60 + Number(m[3] ?? 0) : 0;
}

function vimeo(u: URL): VideoSource | null {
  const h = host(u);
  let id: string | undefined;
  let hash = u.searchParams.get("h") ?? undefined;
  if (h === "vimeo.com") {
    // vimeo.com/123456, vimeo.com/123456/abcdef (unlisted), vimeo.com/channels/x/123456
    const parts = u.pathname.split("/").filter(Boolean);
    const i = parts.findIndex((p) => /^\d{5,}$/.test(p));
    if (i >= 0) {
      id = parts[i];
      if (parts[i + 1] && /^[a-f0-9]{6,}$/i.test(parts[i + 1]!)) hash ??= parts[i + 1];
    }
  } else if (h === "player.vimeo.com") id = /^\/video\/(\d+)/.exec(u.pathname)?.[1];
  if (!id) return null;
  const params = new URLSearchParams({ autoplay: "1", dnt: "1", ...(hash && { h: hash }) });
  return { kind: "embed", provider: "vimeo", url: u.href, embedUrl: `https://player.vimeo.com/video/${id}?${params}`, poster: null, vertical: false };
}

function facebook(u: URL): VideoSource | null {
  const h = host(u);
  const isVideo =
    h === "fb.watch" ||
    ((h === "facebook.com" || h === "fb.com") && (/\/(videos|reel|reels|watch)\b/.test(u.pathname) || u.pathname.startsWith("/share/v/") || u.pathname.startsWith("/share/r/")));
  if (!isVideo) return null;
  const params = new URLSearchParams({ href: u.href, show_text: "false", autoplay: "true" });
  return { kind: "embed", provider: "facebook", url: u.href, embedUrl: `https://www.facebook.com/plugins/video.php?${params}`, poster: null, vertical: /\/(reel|reels|share\/r)\b/.test(u.pathname) };
}

function instagram(u: URL): VideoSource | null {
  if (host(u) !== "instagram.com") return null;
  const m = /^\/(?:[^/]+\/)?(p|reel|reels|tv)\/([A-Za-z0-9_-]+)/.exec(u.pathname);
  if (!m) return null;
  const type = m[1] === "reels" ? "reel" : m[1];
  return { kind: "embed", provider: "instagram", url: u.href, embedUrl: `https://www.instagram.com/${type}/${m[2]}/embed/`, poster: null, vertical: true };
}

function tiktok(u: URL): VideoSource | null {
  if (host(u) !== "tiktok.com") return null;
  const id = /\/video\/(\d+)/.exec(u.pathname)?.[1] ?? /^\/embed\/(?:v2\/)?(\d+)/.exec(u.pathname)?.[1];
  if (!id) return null;
  return { kind: "embed", provider: "tiktok", url: u.href, embedUrl: `https://www.tiktok.com/embed/v2/${id}`, poster: null, vertical: true };
}

function dailymotion(u: URL): VideoSource | null {
  const h = host(u);
  const id = h === "dai.ly" ? u.pathname.split("/")[1] : h === "dailymotion.com" ? /^\/(?:embed\/)?video\/([a-z0-9]+)/i.exec(u.pathname)?.[1] : undefined;
  if (!id) return null;
  return { kind: "embed", provider: "dailymotion", url: u.href, embedUrl: `https://geo.dailymotion.com/player.html?video=${id}&autoplay=1`, poster: `https://www.dailymotion.com/thumbnail/video/${id}`, vertical: false };
}

function drive(u: URL): VideoSource | null {
  if (u.hostname !== "drive.google.com") return null;
  const id = /^\/file\/d\/([A-Za-z0-9_-]{10,})/.exec(u.pathname)?.[1] ?? (u.pathname === "/open" ? u.searchParams.get("id") : null);
  if (!id || !/^[A-Za-z0-9_-]{10,}$/.test(id)) return null;
  return { kind: "embed", provider: "drive", url: u.href, embedUrl: `https://drive.google.com/file/d/${id}/preview`, poster: null, vertical: false };
}

/** Inserts Cloudinary delivery settings after /video/upload/. */
function cloudinaryVideo(rest: string, cloudUrl: string, transformation: string, ext?: string): string {
  const base = cloudUrl.slice(0, cloudUrl.length - rest.length);
  const path = ext ? rest.replace(/\.[a-z0-9]+$/i, "") + `.${ext}` : rest;
  return `${base}${transformation}/${path}`;
}

function file(u: URL): VideoSource | null {
  const clean = `${u.origin}${u.pathname}`;
  const m = CLOUDINARY_VIDEO.exec(clean);
  if (m) {
    const rest = m[1]!;
    return {
      kind: "file",
      provider: "cloudinary",
      url: clean,
      // Cloudinary converts any uploaded format to one each browser can play, at most 1920 px wide.
      src: cloudinaryVideo(rest, clean, "f_auto,q_auto,c_limit,w_1920"),
      poster: cloudinaryVideo(rest, clean, "so_0,f_jpg,q_auto,c_limit,w_1600", "jpg"),
      vertical: false,
    };
  }
  if (VIDEO_FILE.test(u.pathname)) return { kind: "file", provider: "file", url: u.href, src: u.href, poster: null, vertical: false };
  return null;
}

/** Reads a stored video link. Null when it is empty or not a supported link. */
export function parseVideo(value: string | null | undefined): VideoSource | null {
  const raw = value?.trim();
  if (!raw || raw.length > VIDEO_URL_MAX) return null;
  let u: URL;
  try {
    u = new URL(raw);
  } catch {
    return null;
  }
  if (u.protocol !== "https:") return null;
  return youtube(u) ?? vimeo(u) ?? facebook(u) ?? instagram(u) ?? tiktok(u) ?? dailymotion(u) ?? drive(u) ?? file(u);
}

/** Why a video link cannot be used, or null when it is fine (an empty value is fine). */
export function videoUrlProblem(value: string | null | undefined): string | null {
  const v = value?.trim();
  if (!v) return null;
  if (v.length > VIDEO_URL_MAX) return "The video link is too long.";
  if (parseVideo(v)) return null;
  if (/^http:\/\//i.test(v)) return "Use the https:// version of the link.";
  if (/^https:\/\/(vm|vt)\.tiktok\.com\//i.test(v)) return "Open the TikTok short link in a browser and paste the full address (it contains /video/ and a number).";
  if (/^https:\/\/(www\.)?(twitter|x)\.com\//i.test(v)) return "X (Twitter) videos cannot be embedded. Post the video on YouTube, Facebook or Instagram and paste that link.";
  return SUPPORTED_VIDEO_LINKS;
}

/** A video file that can play silently in the background (homepage hero); null for embedded players. */
export function backgroundVideoSrc(source: VideoSource): string | null {
  if (source.kind !== "file") return null;
  if (source.provider === "file") return source.src;
  const m = CLOUDINARY_VIDEO.exec(source.url);
  return m ? cloudinaryVideo(m[1]!, source.url, "f_auto,q_auto:low,ac_none,c_limit,w_1600") : null;
}

/** Frame shape for a video: portrait for Shorts, Reels and TikToks, otherwise 16:9. */
export function videoFrameClass(source: VideoSource): string {
  return source.vertical ? "mx-auto aspect-[9/16] w-full max-w-[22rem]" : "aspect-video";
}
