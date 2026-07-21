import { promises as fs } from "fs";
import path from "path";
import { DEFAULT_PORTAL, PortalData } from "./types";

export * from "./types";

const PORTAL_PATH = path.join(process.cwd(), "data", "portal.json");

export async function loadPortal(): Promise<PortalData> {
  try {
    const raw = await fs.readFile(PORTAL_PATH, "utf-8");
    const stored = JSON.parse(raw) as Partial<PortalData>;
    return {
      siteTitle: stored.siteTitle ?? DEFAULT_PORTAL.siteTitle,
      siteTagline: stored.siteTagline ?? DEFAULT_PORTAL.siteTagline,
      brand: { ...DEFAULT_PORTAL.brand, ...stored.brand },
      commerce: { ...DEFAULT_PORTAL.commerce, ...stored.commerce },
      spotlightr: { ...DEFAULT_PORTAL.spotlightr, ...stored.spotlightr },
      pillars: Array.isArray(stored.pillars)
        ? stored.pillars
        : structuredClone(DEFAULT_PORTAL.pillars),
      courses: Array.isArray(stored.courses)
        ? stored.courses
        : structuredClone(DEFAULT_PORTAL.courses),
    };
  } catch {
    return structuredClone(DEFAULT_PORTAL);
  }
}

export async function savePortal(data: PortalData): Promise<void> {
  await fs.mkdir(path.dirname(PORTAL_PATH), { recursive: true });
  await fs.writeFile(PORTAL_PATH, JSON.stringify(data, null, 2), "utf-8");
}
