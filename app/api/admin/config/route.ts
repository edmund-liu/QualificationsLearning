import { NextRequest, NextResponse } from "next/server";
import { isAuthed, isDefaultPassword } from "@/lib/auth";
import {
  AppConfig,
  DEFAULT_CONFIG,
  loadConfig,
  saveConfig,
} from "@/lib/config";

export const runtime = "nodejs";

export async function GET(req: NextRequest) {
  if (!isAuthed(req)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const config = await loadConfig();
  return NextResponse.json({ config, defaultPassword: isDefaultPassword() });
}

export async function PUT(req: NextRequest) {
  if (!isAuthed(req)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  let body: { config?: unknown };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }
  if (!body.config || typeof body.config !== "object") {
    return NextResponse.json({ error: "config is required" }, { status: 400 });
  }

  // Shape the incoming object against the known config structure: unknown
  // keys are dropped, missing keys keep their current values.
  const current = await loadConfig();
  const next = shape(current, body.config as Record<string, unknown>) as AppConfig;
  next.integrations = sanitizeIntegrations(
    (body.config as { integrations?: unknown }).integrations,
    current.integrations
  );

  await saveConfig(next);
  return NextResponse.json({ config: next });
}

function shape<T>(current: T, incoming: unknown): T {
  if (Array.isArray(current)) {
    // Arrays (integrations) are handled separately with their own sanitizer.
    return current;
  }
  if (typeof current === "object" && current !== null) {
    if (typeof incoming !== "object" || incoming === null) return current;
    const out: Record<string, unknown> = {};
    for (const key of Object.keys(current)) {
      out[key] = shape(
        (current as Record<string, unknown>)[key],
        (incoming as Record<string, unknown>)[key]
      );
    }
    return out as T;
  }
  if (incoming === undefined || incoming === null) return current;
  if (typeof incoming !== typeof current) return current;
  return incoming as T;
}

function sanitizeIntegrations(
  incoming: unknown,
  fallback: AppConfig["integrations"]
): AppConfig["integrations"] {
  if (!Array.isArray(incoming)) return fallback;
  const types = new Set(["rest", "webhook", "database"]);
  return incoming
    .filter((i): i is Record<string, unknown> => !!i && typeof i === "object")
    .map((i) => ({
      id: str(i.id) || crypto.randomUUID(),
      name: str(i.name),
      type: (types.has(str(i.type)) ? str(i.type) : "rest") as
        | "rest"
        | "webhook"
        | "database",
      baseUrl: str(i.baseUrl),
      apiKey: str(i.apiKey),
      description: str(i.description),
      enabled: i.enabled === true,
    }))
    .filter((i) => i.name.length > 0);
}

function str(v: unknown): string {
  return typeof v === "string" ? v : "";
}

export async function DELETE(req: NextRequest) {
  if (!isAuthed(req)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  await saveConfig(structuredClone(DEFAULT_CONFIG));
  return NextResponse.json({ config: DEFAULT_CONFIG });
}
