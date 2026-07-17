/**
 * Central application configuration for the AI Employee.
 *
 * Stored as JSON on disk (data/app-config.json) so the app runs with zero
 * external services. The ConfigStore surface (loadConfig/saveConfig) is the
 * single integration point — swap the file I/O here for Prisma/SQLite or a
 * hosted database without touching the rest of the app.
 */

export type ProviderId = "demo" | "claude" | "openai";

export interface PersonaConfig {
  /** Display name of the AI employee, e.g. "Ava" */
  name: string;
  jobTitle: string;
  organization: string;
  /** Freeform personality & behaviour description injected into the system prompt */
  personality: string;
  /** First message the avatar speaks when a visitor arrives */
  greeting: string;
  /** Facts, FAQs and domain knowledge the employee should know */
  knowledge: string;
  /** Optional extra system-prompt text appended verbatim */
  customSystemPrompt: string;
}

export interface AIConfig {
  provider: ProviderId;
  temperature: number;
  claude: { apiKey: string; model: string; maxTokens: number };
  openai: { apiKey: string; model: string; maxTokens: number };
}

export interface VoiceConfig {
  enabled: boolean;
  /** BCP-47 tag used for both speech recognition and synthesis, e.g. "en-US" */
  language: string;
  /** Preferred browser TTS voice name; empty = browser default for language */
  voiceName: string;
  rate: number;
  pitch: number;
}

export interface AppearanceConfig {
  primaryColor: string;
  accentColor: string;
  /** Optional URL to a .glb avatar (Ready Player Me compatible). Empty = built-in 3D avatar */
  avatarUrl: string;
}

export interface KioskConfig {
  attractMessage: string;
  /** Seconds of inactivity before the kiosk returns to the attract screen */
  idleTimeoutSec: number;
  /** Automatically re-open the microphone after the avatar finishes speaking */
  autoListen: boolean;
}

export interface IntegrationConfig {
  id: string;
  name: string;
  type: "rest" | "webhook" | "database";
  baseUrl: string;
  apiKey: string;
  description: string;
  enabled: boolean;
}

export interface VisionConfig {
  /** Placeholder for the webcam-vision roadmap item (see lib/vision) */
  enabled: boolean;
}

export interface AppConfig {
  persona: PersonaConfig;
  ai: AIConfig;
  voice: VoiceConfig;
  appearance: AppearanceConfig;
  kiosk: KioskConfig;
  integrations: IntegrationConfig[];
  vision: VisionConfig;
}

export const DEFAULT_CONFIG: AppConfig = {
  persona: {
    name: "Ava",
    jobTitle: "Digital Assistant",
    organization: "Your Company",
    personality:
      "Warm, professional and concise. You proactively offer help, ask clarifying questions, and recommend relevant products or services when appropriate.",
    greeting: "Hi, I'm Ava, your digital assistant. How can I help you today?",
    knowledge:
      "Opening hours: Mon-Fri 9am-6pm. For urgent matters, visitors can ask to be connected to a human colleague.",
    customSystemPrompt: "",
  },
  ai: {
    provider: "demo",
    temperature: 0.7,
    claude: { apiKey: "", model: "claude-sonnet-5", maxTokens: 1024 },
    openai: { apiKey: "", model: "gpt-4o-mini", maxTokens: 1024 },
  },
  voice: {
    enabled: true,
    language: "en-US",
    voiceName: "",
    rate: 1,
    pitch: 1,
  },
  appearance: {
    primaryColor: "#22d3ee",
    accentColor: "#818cf8",
    avatarUrl: "",
  },
  kiosk: {
    attractMessage: "Tap anywhere to talk to me",
    idleTimeoutSec: 90,
    autoListen: true,
  },
  integrations: [],
  vision: { enabled: false },
};

/** Config subset that is safe to expose to the (unauthenticated) widget/kiosk. */
export function publicConfig(config: AppConfig) {
  return {
    persona: {
      name: config.persona.name,
      jobTitle: config.persona.jobTitle,
      organization: config.persona.organization,
      greeting: config.persona.greeting,
    },
    voice: config.voice,
    appearance: config.appearance,
    kiosk: config.kiosk,
    provider: config.ai.provider,
  };
}

export type PublicConfig = ReturnType<typeof publicConfig>;
