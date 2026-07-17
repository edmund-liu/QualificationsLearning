import type { AIProvider, ChatContext } from "./types";

/** Anthropic Claude provider (Messages API via fetch — no SDK dependency). */
export const claudeProvider: AIProvider = {
  id: "claude",
  async chat({ system, messages, config }: ChatContext): Promise<string> {
    const { apiKey, model, maxTokens } = config.ai.claude;
    if (!apiKey) {
      throw new Error("Claude API key is not configured. Add it in the admin panel.");
    }

    const res = await fetch("https://api.anthropic.com/v1/messages", {
      method: "POST",
      headers: {
        "content-type": "application/json",
        "x-api-key": apiKey,
        "anthropic-version": "2023-06-01",
      },
      body: JSON.stringify({
        model,
        max_tokens: maxTokens,
        temperature: config.ai.temperature,
        system,
        messages: messages.map((m) => ({ role: m.role, content: m.content })),
      }),
    });

    if (!res.ok) {
      const body = await res.text().catch(() => "");
      throw new Error(`Claude API error ${res.status}: ${body.slice(0, 300)}`);
    }

    const data = (await res.json()) as {
      content?: Array<{ type: string; text?: string }>;
    };
    const text = (data.content ?? [])
      .filter((b) => b.type === "text" && b.text)
      .map((b) => b.text)
      .join("\n");
    if (!text) throw new Error("Claude API returned an empty response.");
    return text;
  },
};
