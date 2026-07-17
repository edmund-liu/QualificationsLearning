import type { AIProvider, ChatContext } from "./types";

/** OpenAI provider (Chat Completions API via fetch — no SDK dependency). */
export const openaiProvider: AIProvider = {
  id: "openai",
  async chat({ system, messages, config }: ChatContext): Promise<string> {
    const { apiKey, model, maxTokens } = config.ai.openai;
    if (!apiKey) {
      throw new Error("OpenAI API key is not configured. Add it in the admin panel.");
    }

    const res = await fetch("https://api.openai.com/v1/chat/completions", {
      method: "POST",
      headers: {
        "content-type": "application/json",
        authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model,
        max_tokens: maxTokens,
        temperature: config.ai.temperature,
        messages: [
          { role: "system", content: system },
          ...messages.map((m) => ({ role: m.role, content: m.content })),
        ],
      }),
    });

    if (!res.ok) {
      const body = await res.text().catch(() => "");
      throw new Error(`OpenAI API error ${res.status}: ${body.slice(0, 300)}`);
    }

    const data = (await res.json()) as {
      choices?: Array<{ message?: { content?: string } }>;
    };
    const text = data.choices?.[0]?.message?.content ?? "";
    if (!text) throw new Error("OpenAI API returned an empty response.");
    return text;
  },
};
