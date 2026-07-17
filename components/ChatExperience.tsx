"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Avatar3D from "./Avatar3D";
import { useSpeech } from "@/hooks/useSpeech";
import { DEFAULT_CONFIG, type PublicConfig } from "@/lib/config-schema";
import type { ChatMessage } from "@/lib/ai/types";

interface ChatExperienceProps {
  /** Kiosk mode: fullscreen, attract screen, hands-free listening loop */
  kiosk?: boolean;
}

const FALLBACK_CONFIG: PublicConfig = {
  persona: {
    name: DEFAULT_CONFIG.persona.name,
    jobTitle: DEFAULT_CONFIG.persona.jobTitle,
    organization: DEFAULT_CONFIG.persona.organization,
    greeting: DEFAULT_CONFIG.persona.greeting,
  },
  voice: DEFAULT_CONFIG.voice,
  appearance: DEFAULT_CONFIG.appearance,
  kiosk: DEFAULT_CONFIG.kiosk,
  provider: DEFAULT_CONFIG.ai.provider,
};

export default function ChatExperience({ kiosk = false }: ChatExperienceProps) {
  const [config, setConfig] = useState<PublicConfig>(FALLBACK_CONFIG);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState("");
  const [thinking, setThinking] = useState(false);
  const [error, setError] = useState("");
  const [attract, setAttract] = useState(kiosk);
  const [greeted, setGreeted] = useState(false);

  const speech = useSpeech(config.voice);
  const speechRef = useRef(speech);
  speechRef.current = speech;

  const transcriptRef = useRef<HTMLDivElement>(null);
  const idleTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const configRef = useRef(config);
  configRef.current = config;
  // Refs mirror state so voice callbacks (created once) never go stale.
  const messagesRef = useRef<ChatMessage[]>(messages);
  messagesRef.current = messages;
  const thinkingRef = useRef(thinking);
  thinkingRef.current = thinking;

  useEffect(() => {
    fetch("/api/config")
      .then((r) => (r.ok ? r.json() : null))
      .then((c: PublicConfig | null) => c && setConfig(c))
      .catch(() => {});
  }, []);

  useEffect(() => {
    transcriptRef.current?.scrollTo({
      top: transcriptRef.current.scrollHeight,
      behavior: "smooth",
    });
  }, [messages, thinking]);

  // Kiosk: return to the attract screen after inactivity.
  const touchIdle = useCallback(() => {
    if (!kiosk) return;
    if (idleTimer.current) clearTimeout(idleTimer.current);
    idleTimer.current = setTimeout(() => {
      setAttract(true);
      setGreeted(false);
      setMessages([]);
      speechRef.current.cancelSpeak();
      speechRef.current.stopListening();
    }, configRef.current.kiosk.idleTimeoutSec * 1000);
  }, [kiosk]);

  useEffect(() => () => {
    if (idleTimer.current) clearTimeout(idleTimer.current);
  }, []);

  const sendRef = useRef<(raw: string) => Promise<void>>(async () => {});

  const listen = useCallback(() => {
    speechRef.current.startListening((text) => {
      void sendRef.current(text);
    });
  }, []);

  const send = useCallback(
    async (raw: string) => {
      const text = raw.trim();
      if (!text || thinkingRef.current) return;
      setError("");
      setInput("");
      touchIdle();

      const history: ChatMessage[] = [
        ...messagesRef.current,
        { role: "user", content: text },
      ];
      setMessages(history);
      setThinking(true);
      try {
        const res = await fetch("/api/chat", {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ messages: history }),
        });
        const data = (await res.json()) as { reply?: string; error?: string };
        if (!res.ok || !data.reply) {
          throw new Error(data.error || "The assistant is unavailable right now.");
        }
        setMessages([...history, { role: "assistant", content: data.reply }]);
        speechRef.current.speak(data.reply, () => {
          // Hands-free loop on kiosks: reopen the mic after replying.
          if (kiosk && configRef.current.kiosk.autoListen) listen();
        });
      } catch (e) {
        setError(e instanceof Error ? e.message : "Something went wrong.");
      } finally {
        setThinking(false);
        touchIdle();
      }
    },
    [kiosk, listen, touchIdle]
  );
  sendRef.current = send;

  const greet = useCallback(() => {
    const greeting = configRef.current.persona.greeting;
    if (greeting) {
      setMessages((m) =>
        m.length === 0 ? [{ role: "assistant", content: greeting }] : m
      );
      speechRef.current.speak(greeting, () => {
        if (kiosk && configRef.current.kiosk.autoListen) listen();
      });
    }
    setGreeted(true);
  }, [kiosk, listen]);

  // Website mode: show the greeting in the transcript without audio
  // (browsers block autoplaying speech before a user gesture anyway).
  useEffect(() => {
    if (!kiosk && !greeted && config.persona.greeting && messages.length === 0) {
      setMessages([{ role: "assistant", content: config.persona.greeting }]);
      setGreeted(true);
    }
  }, [kiosk, greeted, config, messages.length]);

  const wake = () => {
    setAttract(false);
    touchIdle();
    greet();
  };

  const micToggle = () => {
    touchIdle();
    if (speech.listening) speech.stopListening();
    else listen();
  };

  const { persona, appearance } = config;
  const avatarState = {
    speaking: speech.speaking,
    listening: speech.listening,
    thinking,
  };

  // ---- Kiosk attract screen ---------------------------------------------
  if (kiosk && attract) {
    return (
      <button
        onClick={wake}
        className="fixed inset-0 flex cursor-pointer flex-col items-center justify-center gap-6 bg-slate-950 text-center"
      >
        <Avatar3D
          primaryColor={appearance.primaryColor}
          accentColor={appearance.accentColor}
          avatarUrl={appearance.avatarUrl}
          state={{ speaking: false, listening: false, thinking: false }}
          className="h-[55vh] w-full"
        />
        <div>
          <h1 className="text-4xl font-semibold text-white">
            {persona.name} · {persona.jobTitle}
          </h1>
          <p className="mt-3 animate-pulse text-xl text-slate-300">
            {config.kiosk.attractMessage}
          </p>
        </div>
      </button>
    );
  }

  return (
    <div
      className={`flex h-full min-h-0 w-full ${kiosk ? "fixed inset-0 bg-slate-950" : ""} flex-col md:flex-row`}
      onPointerDown={touchIdle}
    >
      {/* Avatar pane */}
      <div className="relative flex min-h-[40vh] flex-1 flex-col items-center justify-center md:min-h-0">
        <Avatar3D
          primaryColor={appearance.primaryColor}
          accentColor={appearance.accentColor}
          avatarUrl={appearance.avatarUrl}
          state={avatarState}
          className="h-full max-h-[70vh] min-h-[300px] w-full"
        />
        <div className="pointer-events-none absolute bottom-4 left-1/2 -translate-x-1/2 rounded-full bg-slate-900/80 px-5 py-2 text-center backdrop-blur">
          <span className="font-medium text-white">{persona.name}</span>
          <span className="text-slate-400"> · {persona.jobTitle}</span>
          <span
            className="ml-3 text-sm"
            style={{ color: appearance.primaryColor }}
          >
            {speech.listening
              ? "Listening…"
              : thinking
                ? "Thinking…"
                : speech.speaking
                  ? "Speaking"
                  : "Online"}
          </span>
        </div>
      </div>

      {/* Conversation pane */}
      <div className="flex w-full flex-col border-t border-slate-800 md:w-[420px] md:border-l md:border-t-0">
        <div
          ref={transcriptRef}
          className="flex-1 space-y-3 overflow-y-auto p-4"
          aria-live="polite"
        >
          {messages.map((m, i) => (
            <div
              key={i}
              className={`max-w-[85%] whitespace-pre-wrap rounded-2xl px-4 py-2.5 text-[15px] leading-relaxed ${
                m.role === "user"
                  ? "ml-auto rounded-br-sm bg-slate-700 text-white"
                  : "rounded-bl-sm bg-slate-800/80 text-slate-100"
              }`}
            >
              {m.content}
            </div>
          ))}
          {speech.listening && speech.interim && (
            <div className="ml-auto max-w-[85%] rounded-2xl rounded-br-sm bg-slate-700/50 px-4 py-2.5 text-[15px] italic text-slate-300">
              {speech.interim}
            </div>
          )}
          {thinking && (
            <div className="flex gap-1.5 px-2 py-2">
              {[0, 1, 2].map((i) => (
                <span
                  key={i}
                  className="h-2 w-2 animate-bounce rounded-full"
                  style={{
                    backgroundColor: appearance.primaryColor,
                    animationDelay: `${i * 0.15}s`,
                  }}
                />
              ))}
            </div>
          )}
          {error && (
            <div className="rounded-xl border border-red-500/40 bg-red-500/10 px-4 py-2.5 text-sm text-red-300">
              {error}
            </div>
          )}
        </div>

        {/* Input bar */}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            void send(input);
          }}
          className="flex items-center gap-2 border-t border-slate-800 p-3"
        >
          <button
            type="button"
            onClick={micToggle}
            disabled={!speech.sttSupported}
            title={
              speech.sttSupported
                ? speech.listening
                  ? "Stop listening"
                  : "Talk to me"
                : "Voice input needs Chrome or Edge"
            }
            className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-full transition ${
              speech.listening
                ? "animate-pulse text-slate-900"
                : "bg-slate-800 text-slate-200 hover:bg-slate-700"
            } disabled:cursor-not-allowed disabled:opacity-40`}
            style={
              speech.listening
                ? { backgroundColor: appearance.primaryColor }
                : undefined
            }
          >
            <MicIcon />
          </button>
          <input
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder={`Ask ${persona.name} anything…`}
            className="h-11 flex-1 rounded-full border border-slate-700 bg-slate-900 px-4 text-[15px] text-white outline-none placeholder:text-slate-500 focus:border-slate-500"
          />
          <button
            type="submit"
            disabled={!input.trim() || thinking}
            className="h-11 rounded-full px-5 font-medium text-slate-900 transition disabled:opacity-40"
            style={{ backgroundColor: appearance.primaryColor }}
          >
            Send
          </button>
        </form>
      </div>
    </div>
  );
}

function MicIcon() {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M12 1a3 3 0 0 0-3 3v8a3 3 0 0 0 6 0V4a3 3 0 0 0-3-3z" />
      <path d="M19 10v2a7 7 0 0 1-14 0v-2" />
      <line x1="12" y1="19" x2="12" y2="23" />
    </svg>
  );
}
