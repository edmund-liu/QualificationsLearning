import { NextRequest, NextResponse } from "next/server";
import { loadConfig } from "@/lib/config";
import { getProvider } from "@/lib/ai";
import { buildSystemPrompt } from "@/lib/ai/prompt";
import type { ChatMessage } from "@/lib/ai/types";

export const runtime = "nodejs";

const MAX_HISTORY = 20;
const MAX_MESSAGE_CHARS = 4000;

export async function POST(req: NextRequest) {
  let body: { messages?: unknown };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const messages = sanitizeMessages(body.messages);
  if (messages.length === 0) {
    return NextResponse.json({ error: "messages is required" }, { status: 400 });
  }

  const config = await loadConfig();
  const provider = getProvider(config);

  try {
    const reply = await provider.chat({
      system: buildSystemPrompt(config),
      messages,
      config,
    });
    return NextResponse.json({ reply, provider: provider.id });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Unknown error";
    console.error("[chat] provider error:", message);
    return NextResponse.json(
      { error: `The AI provider failed: ${message}` },
      { status: 502 }
    );
  }
}

function sanitizeMessages(input: unknown): ChatMessage[] {
  if (!Array.isArray(input)) return [];
  const clean: ChatMessage[] = [];
  for (const m of input) {
    if (
      m &&
      typeof m === "object" &&
      (m as ChatMessage).role !== undefined &&
      typeof (m as ChatMessage).content === "string"
    ) {
      const role = (m as ChatMessage).role;
      if (role === "user" || role === "assistant") {
        clean.push({
          role,
          content: (m as ChatMessage).content.slice(0, MAX_MESSAGE_CHARS),
        });
      }
    }
  }
  // Providers require the transcript to start with a user turn.
  while (clean.length > 0 && clean[0].role !== "user") clean.shift();
  return clean.slice(-MAX_HISTORY);
}
