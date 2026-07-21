import type { VideoSource } from "./types";

/**
 * Turn a pasted watch-page URL into an embeddable player URL.
 * Admins paste whatever link they have; we normalise it here so the
 * frontend player just renders an iframe (or <video> for files).
 */
export function toEmbedUrl(source: VideoSource, url: string): string | null {
  const trimmed = url.trim();
  if (!trimmed) return null;

  switch (source) {
    case "youtube": {
      const id = youtubeId(trimmed);
      return id ? `https://www.youtube-nocookie.com/embed/${id}` : null;
    }
    case "vimeo": {
      if (trimmed.includes("player.vimeo.com")) return trimmed;
      const m = trimmed.match(/vimeo\.com\/(\d+)/);
      return m ? `https://player.vimeo.com/video/${m[1]}` : null;
    }
    case "spotlightr":
      // Spotlightr embed links (watch.spotlightr.com / *.cdn.spotlightr.com)
      // are already iframe-ready; accept whatever the admin pasted.
      return /^https?:\/\//.test(trimmed) ? trimmed : null;
    case "file":
    case "external":
      return /^https?:\/\/|^\//.test(trimmed) ? trimmed : null;
  }
}

function youtubeId(url: string): string | null {
  const patterns = [
    /youtube\.com\/watch\?.*v=([\w-]{6,})/,
    /youtu\.be\/([\w-]{6,})/,
    /youtube\.com\/embed\/([\w-]{6,})/,
    /youtube\.com\/shorts\/([\w-]{6,})/,
  ];
  for (const p of patterns) {
    const m = url.match(p);
    if (m) return m[1];
  }
  return null;
}
