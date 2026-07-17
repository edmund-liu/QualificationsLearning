import { NextResponse } from "next/server";
import { loadConfig, publicConfig } from "@/lib/config";

export const runtime = "nodejs";

/** Public, unauthenticated config subset consumed by the widget and kiosk. */
export async function GET() {
  const config = await loadConfig();
  return NextResponse.json(publicConfig(config));
}
