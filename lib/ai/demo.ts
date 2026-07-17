import type { AIProvider, ChatContext } from "./types";

/**
 * Zero-dependency scripted brain so the avatar, voice and kiosk experience can
 * be demoed without any API key. Switch to Claude or OpenAI in the admin panel
 * for real conversations.
 */

const FALLBACKS = [
  "That's a great question. I'm currently running in demo mode — once my administrator connects me to Claude or OpenAI in the admin panel, I can give you a proper answer.",
  "I'd love to help with that in more depth. Right now I'm in demo mode, so my knowledge is limited — but my full AI brain can be enabled from the admin panel.",
  "Thanks for asking! I'm in demo mode at the moment. When a real AI provider is configured, I can hold a full conversation about that.",
];

export const demoProvider: AIProvider = {
  id: "demo",
  async chat({ messages, config }: ChatContext): Promise<string> {
    const last = messages[messages.length - 1]?.content?.toLowerCase() ?? "";
    const { persona } = config;

    if (/\b(hi|hello|hey|good (morning|afternoon|evening))\b/.test(last)) {
      return `Hello! I'm ${persona.name}, ${withArticle(persona.jobTitle)} at ${persona.organization}. How can I help you today?`;
    }
    if (/\b(who are you|your name|what are you)\b/.test(last)) {
      return `I'm ${persona.name}, a digital AI employee. I work as ${withArticle(persona.jobTitle)} at ${persona.organization}, and I can talk, listen and help visitors like you.`;
    }
    if (/\b(what can you do|help me|capabilit|features?)\b/.test(last)) {
      return "I can chat by text or voice, answer questions about the organization, and make recommendations. My administrator can also connect me to business systems like booking or order lookups.";
    }
    if (/\b(time|date|day)\b/.test(last)) {
      return `It's currently ${new Date().toLocaleString("en-US", {
        weekday: "long",
        hour: "numeric",
        minute: "2-digit",
        month: "long",
        day: "numeric",
      })}.`;
    }
    if (/\b(thank|thanks|bye|goodbye)\b/.test(last)) {
      return "You're very welcome! It was lovely talking to you — come back any time.";
    }
    if (/\b(hours?|open|close|closing)\b/.test(last) && config.persona.knowledge) {
      return config.persona.knowledge.split("\n")[0];
    }

    return FALLBACKS[Math.floor(Math.random() * FALLBACKS.length)];
  },
};

function withArticle(title: string): string {
  return `${/^[aeiou]/i.test(title.trim()) ? "an" : "a"} ${title.trim()}`;
}
