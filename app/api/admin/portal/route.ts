import { NextRequest, NextResponse } from "next/server";
import { isAuthed } from "@/lib/auth";
import {
  Course,
  Lesson,
  Pillar,
  PortalData,
  VideoSource,
  loadPortal,
  savePortal,
} from "@/lib/portal/store";

export const runtime = "nodejs";

export async function GET(req: NextRequest) {
  if (!isAuthed(req)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  return NextResponse.json({ portal: await loadPortal() });
}

export async function PUT(req: NextRequest) {
  if (!isAuthed(req)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  let body: { portal?: unknown };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }
  if (!body.portal || typeof body.portal !== "object") {
    return NextResponse.json({ error: "portal is required" }, { status: 400 });
  }

  const current = await loadPortal();
  const next = sanitize(body.portal as Record<string, unknown>, current);
  await savePortal(next);
  return NextResponse.json({ portal: next });
}

const SOURCES: VideoSource[] = [
  "youtube",
  "vimeo",
  "spotlightr",
  "file",
  "external",
];

function str(v: unknown, fallback = ""): string {
  return typeof v === "string" ? v : fallback;
}

function num(v: unknown, fallback = 0): number {
  return typeof v === "number" && Number.isFinite(v) ? v : fallback;
}

function clampScore(v: unknown): number {
  return Math.max(0, Math.min(100, Math.round(num(v))));
}

function sanitize(incoming: Record<string, unknown>, current: PortalData): PortalData {
  const pillarsIn = Array.isArray(incoming.pillars) ? incoming.pillars : [];
  const pillars: Pillar[] = pillarsIn
    .filter((p): p is Record<string, unknown> => typeof p === "object" && p !== null)
    .slice(0, 4)
    .map((p, i) => ({
      id: str(p.id) || `pillar-${i}`,
      title: str(p.title, "Untitled pillar"),
      tagline: str(p.tagline),
      description: str(p.description),
      color: /^#[0-9a-fA-F]{6}$/.test(str(p.color)) ? str(p.color) : "#38bdf8",
      icon: str(p.icon, "📚"),
      image: str(p.image) || undefined,
      score: clampScore(p.score),
      // clicks are server-owned telemetry; keep the stored value.
      clicks: current.pillars.find((c) => c.id === p.id)?.clicks ?? 0,
      order: num(p.order, i),
    }));

  const coursesIn = Array.isArray(incoming.courses) ? incoming.courses : [];
  const courses: Course[] = coursesIn
    .filter((c): c is Record<string, unknown> => typeof c === "object" && c !== null)
    .map((c, i) => ({
      id: str(c.id) || `course-${Date.now()}-${i}`,
      pillarId: str(c.pillarId),
      title: str(c.title, "Untitled course"),
      description: str(c.description),
      thumbnail: str(c.thumbnail) || undefined,
      level: (["Beginner", "Intermediate", "Advanced"] as const).find(
        (l) => l === c.level
      ),
      published: c.published === true,
      externalUrl: str(c.externalUrl) || undefined,
      order: num(c.order, i),
      lessons: (Array.isArray(c.lessons) ? c.lessons : [])
        .filter(
          (l): l is Record<string, unknown> => typeof l === "object" && l !== null
        )
        .map(
          (l, j): Lesson => ({
            id: str(l.id) || `lesson-${Date.now()}-${j}`,
            title: str(l.title, "Untitled lesson"),
            source: SOURCES.find((s) => s === l.source) ?? "youtube",
            url: str(l.url),
            durationMin: l.durationMin === undefined ? undefined : num(l.durationMin),
            description: str(l.description) || undefined,
          })
        ),
    }));

  return {
    siteTitle: str(incoming.siteTitle, current.siteTitle),
    siteTagline: str(incoming.siteTagline, current.siteTagline),
    pillars: pillars.length === 4 ? pillars : current.pillars,
    courses,
  };
}
