"use client";

import { useState } from "react";
import type { CommerceSettings } from "@/lib/portal/types";

function money(cents: number, currency: string): string {
  return new Intl.NumberFormat("en-SG", {
    style: "currency",
    currency: currency.toUpperCase(),
  }).format(cents / 100);
}

/**
 * Shown on a paid course the learner hasn't unlocked. Offers whichever of
 * the three purchase paths the backend has enabled: buy the course, buy the
 * whole pillar bundle, or subscribe to everything.
 */
export default function Paywall({
  signedIn,
  commerce,
  accent,
  course,
  pillar,
}: {
  signedIn: boolean;
  commerce: CommerceSettings;
  accent: string;
  course: { id: string; title: string; priceCents?: number };
  pillar?: { id: string; title: string; bundlePriceCents?: number };
}) {
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const buy = async (type: "course" | "bundle" | "subscription", refId: string) => {
    setBusy(type);
    setError(null);
    const res = await fetch("/api/commerce/checkout", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ type, refId }),
    }).catch(() => null);
    setBusy(null);
    const json = await res?.json().catch(() => null);
    if (res?.ok && json?.url) {
      window.location.href = json.url;
    } else {
      setError(json?.error ?? "Checkout failed. Please try again.");
    }
  };

  const option =
    "flex w-full items-center justify-between gap-3 rounded-xl border border-white/15 bg-white/5 px-4 py-3 text-left transition hover:border-white/30 disabled:opacity-50";

  return (
    <div className="rounded-2xl border border-white/10 bg-white/5 p-6 backdrop-blur">
      <div className="flex items-center gap-3">
        <span
          className="grid h-10 w-10 place-items-center rounded-full text-lg"
          style={{ backgroundColor: `${accent}22` }}
        >
          🔒
        </span>
        <div>
          <h2 className="font-semibold text-slate-100">This is a premium course</h2>
          <p className="text-xs text-slate-400">
            {signedIn
              ? "Choose how you'd like to unlock it:"
              : "Sign in with Google above, then choose how to unlock it:"}
          </p>
        </div>
      </div>

      <div className="mt-5 space-y-3">
        {commerce.oneTimeEnabled && (course.priceCents ?? 0) > 0 && (
          <button
            disabled={!signedIn || busy !== null}
            onClick={() => buy("course", course.id)}
            className={option}
          >
            <span className="text-sm text-slate-200">
              Buy this course
              <span className="block text-[11px] text-slate-500">Lifetime access to “{course.title}”</span>
            </span>
            <span className="font-bold" style={{ color: accent }}>
              {busy === "course" ? "…" : money(course.priceCents!, commerce.currency)}
            </span>
          </button>
        )}

        {commerce.bundlesEnabled && pillar && (pillar.bundlePriceCents ?? 0) > 0 && (
          <button
            disabled={!signedIn || busy !== null}
            onClick={() => buy("bundle", pillar.id)}
            className={option}
          >
            <span className="text-sm text-slate-200">
              Buy the {pillar.title} bundle
              <span className="block text-[11px] text-slate-500">Every paid course in this pillar</span>
            </span>
            <span className="font-bold" style={{ color: accent }}>
              {busy === "bundle" ? "…" : money(pillar.bundlePriceCents!, commerce.currency)}
            </span>
          </button>
        )}

        {commerce.subscriptionEnabled && commerce.subscriptionPriceCents > 0 && (
          <button
            disabled={!signedIn || busy !== null}
            onClick={() => buy("subscription", "subscription")}
            className={option}
            style={{ borderColor: `${accent}66` }}
          >
            <span className="text-sm text-slate-200">
              {commerce.subscriptionName || "All-Access Membership"}
              <span className="block text-[11px] text-slate-500">Everything on the portal, billed monthly</span>
            </span>
            <span className="font-bold" style={{ color: accent }}>
              {busy === "subscription"
                ? "…"
                : `${money(commerce.subscriptionPriceCents, commerce.currency)}/mo`}
            </span>
          </button>
        )}
      </div>

      {error && <p className="mt-3 text-xs text-rose-400">{error}</p>}
    </div>
  );
}
