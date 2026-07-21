"use client";

import { useEffect, useState } from "react";

interface Me {
  name: string;
  email: string;
  picture?: string;
  subscribed: boolean;
}

/** Google sign-in button / signed-in learner chip for the portal header. */
export default function UserMenu({ accent }: { accent: string }) {
  const [me, setMe] = useState<Me | null>(null);
  const [configured, setConfigured] = useState(true);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    fetch("/api/auth/me")
      .then((r) => r.json())
      .then((j) => {
        setMe(j.user);
        setConfigured(j.googleConfigured);
      })
      .catch(() => {});
  }, []);

  const signOut = async () => {
    await fetch("/api/auth/me", { method: "DELETE" });
    setMe(null);
    setOpen(false);
  };

  if (!me) {
    return (
      <a
        href="/api/auth/google"
        title={configured ? "Sign in with Google" : "Google Sign-In not configured yet (set GOOGLE_CLIENT_ID / GOOGLE_CLIENT_SECRET)"}
        className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/5 px-4 py-1.5 text-xs font-medium text-slate-200 backdrop-blur transition hover:border-white/30"
      >
        <GoogleG />
        Sign in
      </a>
    );
  }

  return (
    <div className="relative">
      <button
        onClick={() => setOpen(!open)}
        className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/5 py-1 pl-1 pr-3 text-xs text-slate-200 backdrop-blur transition hover:border-white/30"
      >
        {me.picture ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={me.picture} alt="" className="h-6 w-6 rounded-full" referrerPolicy="no-referrer" />
        ) : (
          <span
            className="grid h-6 w-6 place-items-center rounded-full text-[10px] font-bold text-slate-900"
            style={{ backgroundColor: accent }}
          >
            {me.name.slice(0, 1).toUpperCase()}
          </span>
        )}
        <span className="max-w-32 truncate">{me.name}</span>
        {me.subscribed && (
          <span
            className="rounded-full px-1.5 py-0.5 text-[9px] font-bold text-slate-900"
            style={{ backgroundColor: accent }}
          >
            MEMBER
          </span>
        )}
      </button>
      {open && (
        <div className="absolute right-0 z-20 mt-2 w-44 rounded-xl border border-white/15 bg-slate-900/95 p-2 text-xs shadow-xl backdrop-blur">
          <p className="truncate px-2 py-1 text-slate-400">{me.email}</p>
          <button
            onClick={signOut}
            className="mt-1 w-full rounded-lg px-2 py-1.5 text-left text-slate-200 hover:bg-white/10"
          >
            Sign out
          </button>
        </div>
      )}
    </div>
  );
}

function GoogleG() {
  return (
    <svg viewBox="0 0 48 48" className="h-3.5 w-3.5" aria-hidden>
      <path fill="#EA4335" d="M24 9.5c3.5 0 6.6 1.2 9 3.5l6.7-6.7C35.6 2.5 30.1 0 24 0 14.6 0 6.5 5.4 2.6 13.2l7.8 6C12.3 13.2 17.7 9.5 24 9.5z" />
      <path fill="#4285F4" d="M46.5 24.5c0-1.6-.1-3.1-.4-4.5H24v9h12.7c-.6 3-2.3 5.5-4.8 7.2l7.4 5.8c4.4-4.1 7.2-10.1 7.2-17.5z" />
      <path fill="#FBBC05" d="M10.4 28.7a14.5 14.5 0 0 1 0-9.4l-7.8-6a24 24 0 0 0 0 21.4l7.8-6z" />
      <path fill="#34A853" d="M24 48c6.1 0 11.2-2 15-5.5l-7.4-5.8c-2 1.4-4.6 2.2-7.6 2.2-6.3 0-11.7-3.7-13.6-9.2l-7.8 6C6.5 42.6 14.6 48 24 48z" />
    </svg>
  );
}
