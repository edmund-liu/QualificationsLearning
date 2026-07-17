import type { AppConfig } from "../config";

/** Build the system prompt for the AI employee from the admin-configured persona. */
export function buildSystemPrompt(config: AppConfig): string {
  const { persona, integrations } = config;
  const parts: string[] = [];

  parts.push(
    `You are ${persona.name}, a ${persona.jobTitle} at ${persona.organization}. ` +
      `You are a digital AI employee represented by an on-screen avatar, talking to visitors ` +
      `on a website or an in-store kiosk.`
  );

  parts.push(
    "Your replies are spoken aloud by a voice avatar, so keep them conversational, " +
      "friendly and short (1-3 sentences unless the visitor asks for detail). " +
      "Never use markdown, bullet lists, code blocks or emojis."
  );

  if (persona.personality.trim()) {
    parts.push(`Personality and behaviour: ${persona.personality.trim()}`);
  }

  if (persona.knowledge.trim()) {
    parts.push(`Things you know about ${persona.organization}:\n${persona.knowledge.trim()}`);
  }

  const enabled = integrations.filter((i) => i.enabled);
  if (enabled.length > 0) {
    parts.push(
      "Connected business systems (you may mention these capabilities, and tool access " +
        "to them is being rolled out): " +
        enabled.map((i) => `${i.name} — ${i.description || i.type}`).join("; ")
    );
  }

  parts.push(
    "If you don't know something, say so honestly and offer to connect the visitor " +
      "with a human colleague."
  );

  if (persona.customSystemPrompt.trim()) {
    parts.push(persona.customSystemPrompt.trim());
  }

  return parts.join("\n\n");
}
