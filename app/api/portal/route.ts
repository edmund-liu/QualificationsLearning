import { NextResponse } from "next/server";
import { loadPortal } from "@/lib/portal/store";

export const runtime = "nodejs";

/** Public portal data: published courses only, pillars sorted for display. */
export async function GET() {
  const data = await loadPortal();
  return NextResponse.json({
    siteTitle: data.siteTitle,
    siteTagline: data.siteTagline,
    pillars: [...data.pillars].sort((a, b) => a.order - b.order),
    courses: data.courses
      .filter((c) => c.published)
      .sort((a, b) => a.order - b.order),
  });
}
