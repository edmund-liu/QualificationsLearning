import type { AppConfig } from "../config";

export interface ChatMessage {
  role: "user" | "assistant";
  content: string;
}

export interface ChatContext {
  system: string;
  messages: ChatMessage[];
  config: AppConfig;
}

export interface AIProvider {
  id: string;
  chat(ctx: ChatContext): Promise<string>;
}
