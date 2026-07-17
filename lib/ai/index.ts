import type { AppConfig } from "../config";
import type { AIProvider } from "./types";
import { claudeProvider } from "./claude";
import { openaiProvider } from "./openai";
import { demoProvider } from "./demo";

/**
 * Provider registry. To add a new AI brain (e.g. a local model behind an
 * OpenAI-compatible endpoint), implement AIProvider and register it here,
 * then add it to the ProviderId union in lib/config.ts.
 */
const PROVIDERS: Record<string, AIProvider> = {
  claude: claudeProvider,
  openai: openaiProvider,
  demo: demoProvider,
};

export function getProvider(config: AppConfig): AIProvider {
  const selected = PROVIDERS[config.ai.provider] ?? demoProvider;
  // Fall back to demo mode gracefully when the selected provider has no key,
  // so a fresh install always works out of the box.
  if (selected.id === "claude" && !config.ai.claude.apiKey) return demoProvider;
  if (selected.id === "openai" && !config.ai.openai.apiKey) return demoProvider;
  return selected;
}
