import { NextRequest, NextResponse } from "next/server";
import { loadPortal, savePortal } from "@/lib/portal/store";

export const runtime = "nodejs";

/** Records a pillar-card click so the backend can see what's popular. */
export async function POST(req: NextRequest) {
  let body: { pillarId?: unknown };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }
  if (typeof body.pillarId !== "string") {
    return NextResponse.json({ error: "pillarId is required" }, { status: 400 });
  }

  const data = await loadPortal();
  const pillar = data.pillars.find((p) => p.id === body.pillarId);
  if (!pillar) {
    return NextResponse.json({ error: "Unknown pillar" }, { status: 404 });
  }
  pillar.clicks += 1;
  await savePortal(data);
  return NextResponse.json({ ok: true, clicks: pillar.clicks });
}
