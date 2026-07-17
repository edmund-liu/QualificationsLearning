"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { VoiceConfig } from "@/lib/config-schema";

/**
 * Voice I/O built on the browser-native Web Speech API — free, no keys,
 * works offline for TTS. STT requires Chrome/Edge (webkitSpeechRecognition);
 * the hook reports support flags so the UI can degrade gracefully.
 */

// Minimal typings for the (non-standard) SpeechRecognition API.
interface SpeechRecognitionLike {
  lang: string;
  interimResults: boolean;
  continuous: boolean;
  onresult: ((e: SpeechRecognitionEventLike) => void) | null;
  onend: (() => void) | null;
  onerror: ((e: { error?: string }) => void) | null;
  start: () => void;
  stop: () => void;
  abort: () => void;
}
interface SpeechRecognitionEventLike {
  resultIndex: number;
  results: ArrayLike<{ isFinal: boolean; 0: { transcript: string } }>;
}

function getRecognitionCtor(): (new () => SpeechRecognitionLike) | null {
  if (typeof window === "undefined") return null;
  const w = window as unknown as Record<string, unknown>;
  return (w.SpeechRecognition ?? w.webkitSpeechRecognition ?? null) as
    | (new () => SpeechRecognitionLike)
    | null;
}

export function useSpeech(voice: VoiceConfig) {
  const [speaking, setSpeaking] = useState(false);
  const [listening, setListening] = useState(false);
  const [interim, setInterim] = useState("");
  const [sttSupported, setSttSupported] = useState(false);
  const [ttsSupported, setTtsSupported] = useState(false);

  const recognitionRef = useRef<SpeechRecognitionLike | null>(null);
  const onFinalRef = useRef<((text: string) => void) | null>(null);
  const voiceRef = useRef(voice);
  voiceRef.current = voice;

  useEffect(() => {
    setSttSupported(getRecognitionCtor() !== null);
    setTtsSupported(typeof window !== "undefined" && "speechSynthesis" in window);
    // Chrome loads voices asynchronously; poke the list so it is ready later.
    if (typeof window !== "undefined" && "speechSynthesis" in window) {
      window.speechSynthesis.getVoices();
    }
    return () => {
      recognitionRef.current?.abort();
      if (typeof window !== "undefined" && "speechSynthesis" in window) {
        window.speechSynthesis.cancel();
      }
    };
  }, []);

  const speak = useCallback((text: string, onDone?: () => void) => {
    if (typeof window === "undefined" || !("speechSynthesis" in window)) {
      onDone?.();
      return;
    }
    const v = voiceRef.current;
    if (!v.enabled) {
      onDone?.();
      return;
    }
    window.speechSynthesis.cancel();

    const clean = stripForSpeech(text);
    if (!clean) {
      onDone?.();
      return;
    }
    const utterance = new SpeechSynthesisUtterance(clean);
    utterance.lang = v.language;
    utterance.rate = v.rate;
    utterance.pitch = v.pitch;

    const voices = window.speechSynthesis.getVoices();
    const preferred =
      (v.voiceName && voices.find((x) => x.name === v.voiceName)) ||
      voices.find((x) => x.lang === v.language) ||
      voices.find((x) => x.lang.startsWith(v.language.split("-")[0]));
    if (preferred) utterance.voice = preferred;

    utterance.onstart = () => setSpeaking(true);
    const finish = () => {
      setSpeaking(false);
      onDone?.();
    };
    utterance.onend = finish;
    utterance.onerror = finish;
    window.speechSynthesis.speak(utterance);
  }, []);

  const cancelSpeak = useCallback(() => {
    if (typeof window !== "undefined" && "speechSynthesis" in window) {
      window.speechSynthesis.cancel();
    }
    setSpeaking(false);
  }, []);

  const stopListening = useCallback(() => {
    recognitionRef.current?.stop();
  }, []);

  const startListening = useCallback(
    (onFinal: (text: string) => void) => {
      const Ctor = getRecognitionCtor();
      if (!Ctor) return false;
      cancelSpeak();
      recognitionRef.current?.abort();

      const rec = new Ctor();
      rec.lang = voiceRef.current.language;
      rec.interimResults = true;
      rec.continuous = false;
      onFinalRef.current = onFinal;

      let finalText = "";
      rec.onresult = (e) => {
        let interimText = "";
        for (let i = e.resultIndex; i < e.results.length; i++) {
          const r = e.results[i];
          if (r.isFinal) finalText += r[0].transcript;
          else interimText += r[0].transcript;
        }
        setInterim(interimText || finalText);
      };
      rec.onend = () => {
        setListening(false);
        setInterim("");
        const text = finalText.trim();
        if (text) onFinalRef.current?.(text);
      };
      rec.onerror = () => {
        // onend fires afterwards and handles cleanup.
      };

      recognitionRef.current = rec;
      setInterim("");
      setListening(true);
      try {
        rec.start();
      } catch {
        setListening(false);
        return false;
      }
      return true;
    },
    [cancelSpeak]
  );

  return {
    speak,
    cancelSpeak,
    speaking,
    startListening,
    stopListening,
    listening,
    interim,
    sttSupported,
    ttsSupported,
  };
}

/** Remove markdown/emoji artifacts so TTS reads naturally. */
function stripForSpeech(text: string): string {
  return text
    .replace(/```[\s\S]*?```/g, " ")
    .replace(/[*_#`>|]/g, "")
    .replace(/\[([^\]]*)\]\([^)]*\)/g, "$1")
    .replace(/\p{Extended_Pictographic}/gu, "")
    .replace(/\s+/g, " ")
    .trim();
}
