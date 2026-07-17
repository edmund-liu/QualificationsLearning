"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import type { AppConfig, IntegrationConfig } from "@/lib/config-schema";

type Tab =
  | "persona"
  | "ai"
  | "voice"
  | "appearance"
  | "kiosk"
  | "integrations";

const TABS: { id: Tab; label: string }[] = [
  { id: "persona", label: "Persona" },
  { id: "ai", label: "AI Brain" },
  { id: "voice", label: "Voice" },
  { id: "appearance", label: "Appearance" },
  { id: "kiosk", label: "Kiosk" },
  { id: "integrations", label: "Integrations" },
];

export default function AdminPanel() {
  const [config, setConfig] = useState<AppConfig | null>(null);
  const [defaultPassword, setDefaultPassword] = useState(false);
  const [needsLogin, setNeedsLogin] = useState(false);
  const [password, setPassword] = useState("");
  const [tab, setTab] = useState<Tab>("persona");
  const [status, setStatus] = useState<{ kind: "ok" | "err"; text: string } | null>(null);
  const [saving, setSaving] = useState(false);

  const loadConfig = useCallback(async () => {
    const res = await fetch("/api/admin/config");
    if (res.status === 401) {
      setNeedsLogin(true);
      setConfig(null);
      return;
    }
    const data = await res.json();
    setConfig(data.config);
    setDefaultPassword(data.defaultPassword);
    setNeedsLogin(false);
  }, []);

  useEffect(() => {
    void loadConfig();
  }, [loadConfig]);

  const login = async (e: React.FormEvent) => {
    e.preventDefault();
    setStatus(null);
    const res = await fetch("/api/admin/login", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ password }),
    });
    if (res.ok) {
      setPassword("");
      await loadConfig();
    } else {
      setStatus({ kind: "err", text: "Incorrect password." });
    }
  };

  const save = async () => {
    if (!config) return;
    setSaving(true);
    setStatus(null);
    try {
      const res = await fetch("/api/admin/config", {
        method: "PUT",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ config }),
      });
      if (!res.ok) throw new Error();
      const data = await res.json();
      setConfig(data.config);
      setStatus({ kind: "ok", text: "Saved. Changes are live immediately." });
    } catch {
      setStatus({ kind: "err", text: "Saving failed — please try again." });
    } finally {
      setSaving(false);
    }
  };

  const reset = async () => {
    if (!window.confirm("Reset ALL settings to factory defaults?")) return;
    const res = await fetch("/api/admin/config", { method: "DELETE" });
    if (res.ok) {
      const data = await res.json();
      setConfig(data.config);
      setStatus({ kind: "ok", text: "Settings reset to defaults." });
    }
  };

  // Immutable nested update helper: patch("ai.claude", { apiKey: "..." })
  const patch = (path: string, value: Record<string, unknown>) => {
    setConfig((prev) => {
      if (!prev) return prev;
      const next = structuredClone(prev) as unknown as Record<string, unknown>;
      let node = next;
      for (const key of path.split(".").filter(Boolean)) {
        node = node[key] as Record<string, unknown>;
      }
      Object.assign(node, value);
      return next as unknown as AppConfig;
    });
  };

  if (needsLogin) {
    return (
      <main className="flex min-h-dvh items-center justify-center p-6">
        <form
          onSubmit={login}
          className="w-full max-w-sm space-y-4 rounded-2xl border border-slate-800 bg-slate-900 p-8"
        >
          <h1 className="text-xl font-semibold">Admin panel</h1>
          <p className="text-sm text-slate-400">
            Sign in to configure your AI employee. The password is set with the{" "}
            <code className="text-slate-300">ADMIN_PASSWORD</code> environment
            variable (default: <code className="text-slate-300">admin</code>).
          </p>
          <input
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="Password"
            autoFocus
            className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 outline-none focus:border-slate-500"
          />
          {status?.kind === "err" && (
            <p className="text-sm text-red-400">{status.text}</p>
          )}
          <button
            type="submit"
            className="w-full rounded-lg bg-cyan-400 py-2 font-medium text-slate-900 hover:bg-cyan-300"
          >
            Sign in
          </button>
        </form>
      </main>
    );
  }

  if (!config) {
    return (
      <main className="flex min-h-dvh items-center justify-center text-slate-400">
        Loading…
      </main>
    );
  }

  return (
    <main className="mx-auto min-h-dvh max-w-4xl p-6">
      <header className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold">AI Employee — Admin</h1>
          <p className="text-sm text-slate-400">
            Configure {config.persona.name}. Changes apply to the website widget
            and every kiosk instantly on save.
          </p>
        </div>
        <nav className="flex gap-3 text-sm">
          <Link href="/" className="text-slate-400 hover:text-white">
            Widget
          </Link>
          <Link href="/kiosk" className="text-slate-400 hover:text-white">
            Kiosk
          </Link>
        </nav>
      </header>

      {defaultPassword && (
        <div className="mb-4 rounded-xl border border-amber-500/40 bg-amber-500/10 px-4 py-3 text-sm text-amber-300">
          You are using the default admin password. Set the{" "}
          <code>ADMIN_PASSWORD</code> environment variable before going live.
        </div>
      )}

      <div className="mb-5 flex flex-wrap gap-2">
        {TABS.map((t) => (
          <button
            key={t.id}
            onClick={() => setTab(t.id)}
            className={`rounded-full px-4 py-1.5 text-sm transition ${
              tab === t.id
                ? "bg-cyan-400 font-medium text-slate-900"
                : "bg-slate-800 text-slate-300 hover:bg-slate-700"
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      <div className="space-y-5 rounded-2xl border border-slate-800 bg-slate-900 p-6">
        {tab === "persona" && (
          <>
            <Field label="Name">
              <TextInput
                value={config.persona.name}
                onChange={(v) => patch("persona", { name: v })}
              />
            </Field>
            <Field label="Job title">
              <TextInput
                value={config.persona.jobTitle}
                onChange={(v) => patch("persona", { jobTitle: v })}
              />
            </Field>
            <Field label="Organization">
              <TextInput
                value={config.persona.organization}
                onChange={(v) => patch("persona", { organization: v })}
              />
            </Field>
            <Field
              label="Greeting"
              hint="Spoken and shown when a visitor starts a conversation."
            >
              <TextArea
                rows={2}
                value={config.persona.greeting}
                onChange={(v) => patch("persona", { greeting: v })}
              />
            </Field>
            <Field
              label="Personality & behaviour"
              hint="Describe tone, style and duties in plain language."
            >
              <TextArea
                rows={4}
                value={config.persona.personality}
                onChange={(v) => patch("persona", { personality: v })}
              />
            </Field>
            <Field
              label="Knowledge base"
              hint="Facts, FAQs, opening hours, product info the employee should know."
            >
              <TextArea
                rows={5}
                value={config.persona.knowledge}
                onChange={(v) => patch("persona", { knowledge: v })}
              />
            </Field>
            <Field
              label="Advanced: extra system prompt"
              hint="Appended verbatim to the generated system prompt."
            >
              <TextArea
                rows={3}
                value={config.persona.customSystemPrompt}
                onChange={(v) => patch("persona", { customSystemPrompt: v })}
              />
            </Field>
          </>
        )}

        {tab === "ai" && (
          <>
            <Field
              label="Provider"
              hint="Demo mode works with no API key. Connect Claude or OpenAI for real conversations; if a key is missing the app falls back to demo mode."
            >
              <select
                value={config.ai.provider}
                onChange={(e) => patch("ai", { provider: e.target.value })}
                className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 outline-none focus:border-slate-500"
              >
                <option value="demo">Demo mode (no API key needed)</option>
                <option value="claude">Anthropic Claude</option>
                <option value="openai">OpenAI</option>
              </select>
            </Field>
            <Field label="Creativity (temperature)" hint={String(config.ai.temperature)}>
              <input
                type="range"
                min={0}
                max={1}
                step={0.05}
                value={config.ai.temperature}
                onChange={(e) => patch("ai", { temperature: Number(e.target.value) })}
                className="w-full"
              />
            </Field>

            <div className="rounded-xl border border-slate-800 p-4">
              <h3 className="mb-3 font-medium">Anthropic Claude</h3>
              <Field label="API key">
                <TextInput
                  type="password"
                  value={config.ai.claude.apiKey}
                  onChange={(v) => patch("ai.claude", { apiKey: v })}
                  placeholder="sk-ant-…"
                />
              </Field>
              <Field label="Model">
                <TextInput
                  value={config.ai.claude.model}
                  onChange={(v) => patch("ai.claude", { model: v })}
                />
              </Field>
              <Field label="Max tokens">
                <NumberInput
                  value={config.ai.claude.maxTokens}
                  onChange={(v) => patch("ai.claude", { maxTokens: v })}
                />
              </Field>
            </div>

            <div className="rounded-xl border border-slate-800 p-4">
              <h3 className="mb-3 font-medium">OpenAI</h3>
              <Field label="API key">
                <TextInput
                  type="password"
                  value={config.ai.openai.apiKey}
                  onChange={(v) => patch("ai.openai", { apiKey: v })}
                  placeholder="sk-…"
                />
              </Field>
              <Field label="Model">
                <TextInput
                  value={config.ai.openai.model}
                  onChange={(v) => patch("ai.openai", { model: v })}
                />
              </Field>
              <Field label="Max tokens">
                <NumberInput
                  value={config.ai.openai.maxTokens}
                  onChange={(v) => patch("ai.openai", { maxTokens: v })}
                />
              </Field>
            </div>
          </>
        )}

        {tab === "voice" && (
          <>
            <Toggle
              label="Voice output enabled"
              checked={config.voice.enabled}
              onChange={(v) => patch("voice", { enabled: v })}
            />
            <Field
              label="Language"
              hint="BCP-47 tag used for speech recognition and synthesis, e.g. en-US, en-GB, zh-CN, ms-MY."
            >
              <TextInput
                value={config.voice.language}
                onChange={(v) => patch("voice", { language: v })}
              />
            </Field>
            <Field
              label="Preferred voice name"
              hint="Optional. Must match a voice installed in the visitor's browser; leave empty for the default voice of the language."
            >
              <TextInput
                value={config.voice.voiceName}
                onChange={(v) => patch("voice", { voiceName: v })}
              />
            </Field>
            <Field label={`Speaking rate: ${config.voice.rate.toFixed(2)}`}>
              <input
                type="range"
                min={0.5}
                max={1.5}
                step={0.05}
                value={config.voice.rate}
                onChange={(e) => patch("voice", { rate: Number(e.target.value) })}
                className="w-full"
              />
            </Field>
            <Field label={`Pitch: ${config.voice.pitch.toFixed(2)}`}>
              <input
                type="range"
                min={0.5}
                max={1.5}
                step={0.05}
                value={config.voice.pitch}
                onChange={(e) => patch("voice", { pitch: Number(e.target.value) })}
                className="w-full"
              />
            </Field>
            <p className="text-sm text-slate-500">
              Voice input (speech recognition) uses the browser&apos;s Web Speech
              API and currently requires Chrome or Edge on the visitor&apos;s
              device.
            </p>
          </>
        )}

        {tab === "appearance" && (
          <>
            <Field label="Primary color" hint="Eyes, mouth and interactive accents.">
              <ColorInput
                value={config.appearance.primaryColor}
                onChange={(v) => patch("appearance", { primaryColor: v })}
              />
            </Field>
            <Field label="Accent color" hint="Halo ring and secondary glow.">
              <ColorInput
                value={config.appearance.accentColor}
                onChange={(v) => patch("appearance", { accentColor: v })}
              />
            </Field>
            <Field
              label="Custom 3D avatar (.glb URL)"
              hint="Optional Ready Player Me compatible model, e.g. https://models.readyplayer.me/….glb — its jaw/blink morph targets are lip-synced automatically. Leave empty for the built-in avatar."
            >
              <TextInput
                value={config.appearance.avatarUrl}
                onChange={(v) => patch("appearance", { avatarUrl: v })}
                placeholder="https://models.readyplayer.me/….glb"
              />
            </Field>
          </>
        )}

        {tab === "kiosk" && (
          <>
            <Field label="Attract message" hint="Shown on the idle kiosk screen.">
              <TextInput
                value={config.kiosk.attractMessage}
                onChange={(v) => patch("kiosk", { attractMessage: v })}
              />
            </Field>
            <Field
              label="Idle timeout (seconds)"
              hint="The kiosk clears the conversation and returns to the attract screen after this much inactivity."
            >
              <NumberInput
                value={config.kiosk.idleTimeoutSec}
                onChange={(v) => patch("kiosk", { idleTimeoutSec: v })}
              />
            </Field>
            <Toggle
              label="Hands-free mode (auto-listen after the avatar speaks)"
              checked={config.kiosk.autoListen}
              onChange={(v) => patch("kiosk", { autoListen: v })}
            />
            <Toggle
              label="Webcam vision (see & greet visitors) — coming soon"
              checked={config.vision.enabled}
              disabled
              onChange={(v) => patch("vision", { enabled: v })}
            />
            <p className="text-sm text-slate-500">
              Deploy the kiosk by opening <code>/kiosk</code> fullscreen on the
              device (Chrome kiosk mode: <code>chrome --kiosk https://your-host/kiosk</code>),
              or embed it on any website with an iframe.
            </p>
          </>
        )}

        {tab === "integrations" && (
          <IntegrationsTab
            integrations={config.integrations}
            onChange={(integrations) =>
              setConfig((c) => (c ? { ...c, integrations } : c))
            }
          />
        )}
      </div>

      <div className="mt-5 flex items-center gap-3">
        <button
          onClick={save}
          disabled={saving}
          className="rounded-lg bg-cyan-400 px-6 py-2 font-medium text-slate-900 hover:bg-cyan-300 disabled:opacity-50"
        >
          {saving ? "Saving…" : "Save changes"}
        </button>
        <button
          onClick={reset}
          className="rounded-lg border border-slate-700 px-4 py-2 text-sm text-slate-400 hover:border-red-500/60 hover:text-red-300"
        >
          Reset to defaults
        </button>
        {status && (
          <span
            className={`text-sm ${status.kind === "ok" ? "text-emerald-400" : "text-red-400"}`}
          >
            {status.text}
          </span>
        )}
      </div>
    </main>
  );
}

// ---- Integrations tab -----------------------------------------------------

function IntegrationsTab({
  integrations,
  onChange,
}: {
  integrations: IntegrationConfig[];
  onChange: (next: IntegrationConfig[]) => void;
}) {
  const add = () => {
    onChange([
      ...integrations,
      {
        id: crypto.randomUUID(),
        name: "",
        type: "rest",
        baseUrl: "",
        apiKey: "",
        description: "",
        enabled: false,
      },
    ]);
  };

  const update = (id: string, partial: Partial<IntegrationConfig>) => {
    onChange(integrations.map((i) => (i.id === id ? { ...i, ...partial } : i)));
  };

  const remove = (id: string) => {
    onChange(integrations.filter((i) => i.id !== id));
  };

  return (
    <>
      <p className="text-sm text-slate-400">
        Register the business systems your AI employee can work with — CRMs,
        booking systems, order databases, webhooks. Enabled integrations are
        already described to the AI so it can talk about these capabilities;
        live tool-calling against them is the next milestone (see{" "}
        <code>lib/integrations</code>).
      </p>
      {integrations.map((i) => (
        <div key={i.id} className="space-y-3 rounded-xl border border-slate-800 p-4">
          <div className="flex flex-wrap items-center gap-3">
            <input
              value={i.name}
              onChange={(e) => update(i.id, { name: e.target.value })}
              placeholder="Name, e.g. Order lookup API"
              className="min-w-40 flex-1 rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 outline-none focus:border-slate-500"
            />
            <select
              value={i.type}
              onChange={(e) =>
                update(i.id, { type: e.target.value as IntegrationConfig["type"] })
              }
              className="rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 outline-none"
            >
              <option value="rest">REST API</option>
              <option value="webhook">Webhook</option>
              <option value="database">Database</option>
            </select>
            <label className="flex items-center gap-2 text-sm text-slate-300">
              <input
                type="checkbox"
                checked={i.enabled}
                onChange={(e) => update(i.id, { enabled: e.target.checked })}
              />
              Enabled
            </label>
            <button
              onClick={() => remove(i.id)}
              className="text-sm text-slate-500 hover:text-red-300"
            >
              Remove
            </button>
          </div>
          <input
            value={i.baseUrl}
            onChange={(e) => update(i.id, { baseUrl: e.target.value })}
            placeholder="Base URL / connection string"
            className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 outline-none focus:border-slate-500"
          />
          <input
            type="password"
            value={i.apiKey}
            onChange={(e) => update(i.id, { apiKey: e.target.value })}
            placeholder="API key / secret (stored server-side)"
            className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 outline-none focus:border-slate-500"
          />
          <input
            value={i.description}
            onChange={(e) => update(i.id, { description: e.target.value })}
            placeholder="What can the AI do with it? e.g. Look up order status by order number"
            className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 outline-none focus:border-slate-500"
          />
        </div>
      ))}
      <button
        onClick={add}
        className="rounded-lg border border-dashed border-slate-600 px-4 py-2 text-sm text-slate-300 hover:border-slate-400"
      >
        + Add integration
      </button>
    </>
  );
}

// ---- Small form primitives ------------------------------------------------

function Field({
  label,
  hint,
  children,
}: {
  label: string;
  hint?: string;
  children: React.ReactNode;
}) {
  return (
    <label className="block">
      <span className="mb-1 block text-sm font-medium text-slate-300">{label}</span>
      {children}
      {hint && <span className="mt-1 block text-xs text-slate-500">{hint}</span>}
    </label>
  );
}

function TextInput({
  value,
  onChange,
  placeholder,
  type = "text",
}: {
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
  type?: string;
}) {
  return (
    <input
      type={type}
      value={value}
      onChange={(e) => onChange(e.target.value)}
      placeholder={placeholder}
      className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 outline-none focus:border-slate-500"
    />
  );
}

function TextArea({
  value,
  onChange,
  rows,
}: {
  value: string;
  onChange: (v: string) => void;
  rows: number;
}) {
  return (
    <textarea
      rows={rows}
      value={value}
      onChange={(e) => onChange(e.target.value)}
      className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 outline-none focus:border-slate-500"
    />
  );
}

function ColorInput({
  value,
  onChange,
}: {
  value: string;
  onChange: (v: string) => void;
}) {
  return (
    <div className="flex items-center gap-3">
      <input
        type="color"
        value={/^#[0-9a-fA-F]{6}$/.test(value) ? value : "#22d3ee"}
        onChange={(e) => onChange(e.target.value)}
        className="h-10 w-14 cursor-pointer rounded border border-slate-700 bg-slate-950"
      />
      <input
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="w-32 rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 outline-none focus:border-slate-500"
      />
    </div>
  );
}

function NumberInput({
  value,
  onChange,
}: {
  value: number;
  onChange: (v: number) => void;
}) {
  return (
    <input
      type="number"
      value={value}
      onChange={(e) => onChange(Number(e.target.value) || 0)}
      className="w-40 rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 outline-none focus:border-slate-500"
    />
  );
}

function Toggle({
  label,
  checked,
  onChange,
  disabled = false,
}: {
  label: string;
  checked: boolean;
  onChange: (v: boolean) => void;
  disabled?: boolean;
}) {
  return (
    <label
      className={`flex items-center gap-3 ${disabled ? "opacity-50" : "cursor-pointer"}`}
    >
      <input
        type="checkbox"
        checked={checked}
        disabled={disabled}
        onChange={(e) => onChange(e.target.checked)}
        className="h-4 w-4"
      />
      <span className="text-sm text-slate-300">{label}</span>
    </label>
  );
}
