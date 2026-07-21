import { NextRequest, NextResponse } from "next/server";
import { isAuthed } from "@/lib/auth";
import { loadPortal } from "@/lib/portal/store";

export const runtime = "nodejs";

interface SpotlightrVideo {
  id: string;
  name: string;
  embedUrl: string;
  durationMin?: number;
}

/**
 * Lists videos from your Spotlightr account so the admin panel can import
 * them as lessons in one click. Uses the API key saved in portal settings.
 * Spotlightr's API responds to GET api.spotlightr.com/api/getVideos?vooKey=…;
 * the response shape is parsed defensively and upstream errors are surfaced
 * verbatim so misconfigurations are easy to diagnose.
 */
export async function GET(req: NextRequest) {
  if (!isAuthed(req)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const data = await loadPortal();
  const apiKey = data.spotlightr.apiKey.trim();
  if (!apiKey) {
    return NextResponse.json(
      { error: "No Spotlightr API key saved. Add it under Settings → Spotlightr and save first." },
      { status: 400 }
    );
  }

  let res: Response;
  try {
    res = await fetch(
      `https://api.spotlightr.com/api/getVideos?vooKey=${encodeURIComponent(apiKey)}`,
      { headers: { Accept: "application/json" } }
    );
  } catch (e) {
    return NextResponse.json(
      { error: `Could not reach the Spotlightr API: ${e instanceof Error ? e.message : "network error"}` },
      { status: 502 }
    );
  }

  const text = await res.text();
  if (!res.ok) {
    return NextResponse.json(
      { error: `Spotlightr API error (${res.status}): ${text.slice(0, 300)}` },
      { status: 502 }
    );
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(text);
  } catch {
    return NextResponse.json(
      { error: `Spotlightr returned a non-JSON response: ${text.slice(0, 300)}` },
      { status: 502 }
    );
  }

  const videos = extractVideos(parsed);
  return NextResponse.json({ videos });
}

/** Accepts either a bare array or {data|videos: [...]} and tolerant field names. */
function extractVideos(parsed: unknown): SpotlightrVideo[] {
  const list = Array.isArray(parsed)
    ? parsed
    : typeof parsed === "object" && parsed !== null
      ? ((parsed as Record<string, unknown>).data ??
        (parsed as Record<string, unknown>).videos)
      : null;
  if (!Array.isArray(list)) return [];

  return list
    .filter((v): v is Record<string, unknown> => typeof v === "object" && v !== null)
    .map((v) => {
      const id = String(v.id ?? v.videoId ?? v.key ?? "");
      const name = String(v.name ?? v.title ?? v.videoName ?? `Video ${id}`);
      const embed =
        typeof v.embed_url === "string"
          ? v.embed_url
          : typeof v.embedUrl === "string"
            ? v.embedUrl
            : typeof v.url === "string"
              ? v.url
              : id
                ? `https://videos.cdn.spotlightr.com/watch/${id}`
                : "";
      const seconds = Number(v.duration ?? v.length ?? NaN);
      return {
        id,
        name,
        embedUrl: embed,
        durationMin: Number.isFinite(seconds) && seconds > 0 ? Math.round(seconds / 60) : undefined,
      };
    })
    .filter((v) => v.id && v.embedUrl);
}
