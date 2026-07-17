import { promises as fs } from "fs";
import path from "path";
import { AppConfig, DEFAULT_CONFIG } from "./config-schema";

export * from "./config-schema";

const CONFIG_PATH = path.join(process.cwd(), "data", "app-config.json");

function isObject(v: unknown): v is Record<string, unknown> {
  return typeof v === "object" && v !== null && !Array.isArray(v);
}

/** Merge stored values over defaults so new config fields get sane values after upgrades. */
function mergeWithDefaults<T>(defaults: T, stored: unknown): T {
  if (!isObject(defaults) || !isObject(stored)) {
    return (stored === undefined ? defaults : (stored as T)) as T;
  }
  const out: Record<string, unknown> = { ...defaults };
  for (const key of Object.keys(defaults)) {
    if (key in stored) {
      out[key] = mergeWithDefaults(
        (defaults as Record<string, unknown>)[key],
        stored[key]
      );
    }
  }
  return out as T;
}

export async function loadConfig(): Promise<AppConfig> {
  try {
    const raw = await fs.readFile(CONFIG_PATH, "utf-8");
    return mergeWithDefaults(DEFAULT_CONFIG, JSON.parse(raw));
  } catch {
    return structuredClone(DEFAULT_CONFIG);
  }
}

export async function saveConfig(config: AppConfig): Promise<void> {
  await fs.mkdir(path.dirname(CONFIG_PATH), { recursive: true });
  await fs.writeFile(CONFIG_PATH, JSON.stringify(config, null, 2), "utf-8");
}
