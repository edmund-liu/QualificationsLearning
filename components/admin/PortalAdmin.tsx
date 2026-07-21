"use client";

import { useCallback, useEffect, useState } from "react";
import type { Course, Lesson, PortalData, VideoSource } from "@/lib/portal/types";

const SOURCES: VideoSource[] = ["youtube", "vimeo", "spotlightr", "file", "external"];

const input =
  "w-full rounded-lg border border-white/10 bg-slate-900 px-3 py-2 text-sm text-slate-100 outline-none focus:border-sky-400";
const label = "mb-1 block text-xs font-medium text-slate-400";
const btn =
  "rounded-lg px-3 py-1.5 text-xs font-semibold transition disabled:opacity-50";

/**
 * Backend manager for the 3D Learning Portal: sign in with the same admin
 * password as the avatar panel, then edit pillars (names, colors, popularity
 * scores), courses and their video lessons. Nothing is stored until Save.
 */
export default function PortalAdmin() {
  const [authed, setAuthed] = useState<boolean | null>(null);
  const [password, setPassword] = useState("");
  const [portal, setPortal] = useState<PortalData | null>(null);
  const [status, setStatus] = useState<{ kind: "ok" | "err"; text: string } | null>(null);
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    const res = await fetch("/api/admin/portal");
    if (res.status === 401) {
      setAuthed(false);
      return;
    }
    const json = await res.json();
    setPortal(json.portal);
    setAuthed(true);
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const login = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch("/api/admin/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ password }),
    });
    if (res.ok) {
      setStatus(null);
      await load();
    } else {
      setStatus({ kind: "err", text: "Incorrect password." });
    }
  };

  const save = async () => {
    if (!portal) return;
    setSaving(true);
    const res = await fetch("/api/admin/portal", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ portal }),
    });
    setSaving(false);
    if (res.ok) {
      const json = await res.json();
      setPortal(json.portal);
      setStatus({ kind: "ok", text: "Saved — the portal is live with your changes." });
    } else {
      setStatus({ kind: "err", text: "Save failed. Please try again." });
    }
  };

  if (authed === null) {
    return <p className="p-8 text-sm text-slate-500">Loading…</p>;
  }

  if (!authed) {
    return (
      <form onSubmit={login} className="mx-auto mt-24 w-full max-w-sm rounded-2xl border border-white/10 bg-white/5 p-6">
        <h1 className="text-lg font-semibold text-slate-100">Portal admin</h1>
        <p className="mt-1 text-xs text-slate-400">
          Sign in to manage pillars, courses and videos. Uses the same{" "}
          <code>ADMIN_PASSWORD</code> as the avatar admin panel.
        </p>
        <input
          type="password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          placeholder="Admin password"
          className={`${input} mt-4`}
        />
        <button type="submit" className={`${btn} mt-3 w-full bg-sky-500 py-2 text-slate-950 hover:bg-sky-400`}>
          Sign in
        </button>
        {status && <p className="mt-3 text-xs text-rose-400">{status.text}</p>}
      </form>
    );
  }

  if (!portal) return null;
  const set = (patch: Partial<PortalData>) => setPortal({ ...portal, ...patch });

  return (
    <div className="mx-auto max-w-4xl px-4 py-8 sm:px-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-100">Portal admin</h1>
          <p className="mt-1 text-xs text-slate-400">
            Manage the 3D portal:{" "}
            <a href="/portal" target="_blank" className="text-sky-400 hover:underline">
              view live portal ↗
            </a>{" "}
            ·{" "}
            <a href="/admin" className="text-sky-400 hover:underline">
              avatar admin
            </a>
          </p>
        </div>
        <button onClick={save} disabled={saving} className={`${btn} bg-emerald-500 px-5 py-2 text-slate-950 hover:bg-emerald-400`}>
          {saving ? "Saving…" : "Save changes"}
        </button>
      </div>
      {status && (
        <p className={`mt-3 text-xs ${status.kind === "ok" ? "text-emerald-400" : "text-rose-400"}`}>
          {status.text}
        </p>
      )}

      <section className="mt-8 rounded-2xl border border-white/10 bg-white/5 p-5">
        <h2 className="font-semibold text-slate-100">Site</h2>
        <div className="mt-3 grid gap-3 sm:grid-cols-2">
          <div>
            <label className={label}>Portal title</label>
            <input className={input} value={portal.siteTitle} onChange={(e) => set({ siteTitle: e.target.value })} />
          </div>
          <div>
            <label className={label}>Tagline</label>
            <input className={input} value={portal.siteTagline} onChange={(e) => set({ siteTagline: e.target.value })} />
          </div>
        </div>
      </section>

      <section className="mt-6">
        <h2 className="font-semibold text-slate-100">The four pillars</h2>
        <p className="mt-1 text-xs text-slate-500">
          Popularity score (0–100) is the number shown on each card — raise or lower it any time. Clicks are counted automatically from the live portal.
        </p>
        <div className="mt-3 space-y-4">
          {portal.pillars
            .slice()
            .sort((a, b) => a.order - b.order)
            .map((pillar) => (
              <PillarEditor
                key={pillar.id}
                pillar={pillar}
                onChange={(p) =>
                  set({ pillars: portal.pillars.map((x) => (x.id === p.id ? p : x)) })
                }
                onMove={(dir) => {
                  const sorted = portal.pillars.slice().sort((a, b) => a.order - b.order);
                  const i = sorted.findIndex((x) => x.id === pillar.id);
                  const j = i + dir;
                  if (j < 0 || j >= sorted.length) return;
                  [sorted[i], sorted[j]] = [sorted[j], sorted[i]];
                  set({ pillars: sorted.map((p, idx) => ({ ...p, order: idx })) });
                }}
              />
            ))}
        </div>
      </section>

      <section className="mt-8">
        <div className="flex items-center justify-between">
          <h2 className="font-semibold text-slate-100">Courses & videos</h2>
          <button
            onClick={() =>
              set({
                courses: [
                  ...portal.courses,
                  {
                    id: `course-${Date.now()}`,
                    pillarId: portal.pillars[0]?.id ?? "",
                    title: "New course",
                    description: "",
                    published: false,
                    lessons: [],
                    order: portal.courses.length,
                  },
                ],
              })
            }
            className={`${btn} bg-sky-500 text-slate-950 hover:bg-sky-400`}
          >
            + Add course
          </button>
        </div>
        <p className="mt-1 text-xs text-slate-500">
          Aggregate videos from YouTube, Vimeo, Spotlightr, your own hosted files, or link out to external courses. Unpublished courses stay hidden from visitors.
        </p>
        <div className="mt-3 space-y-4">
          {portal.courses.map((course) => (
            <CourseEditor
              key={course.id}
              course={course}
              pillars={portal.pillars}
              onChange={(c) =>
                set({ courses: portal.courses.map((x) => (x.id === c.id ? c : x)) })
              }
              onDelete={() =>
                set({ courses: portal.courses.filter((x) => x.id !== course.id) })
              }
            />
          ))}
        </div>
      </section>
    </div>
  );
}

function PillarEditor({
  pillar,
  onChange,
  onMove,
}: {
  pillar: PortalData["pillars"][number];
  onChange: (p: PortalData["pillars"][number]) => void;
  onMove: (dir: -1 | 1) => void;
}) {
  return (
    <div className="rounded-2xl border border-white/10 bg-white/5 p-5" style={{ borderLeft: `3px solid ${pillar.color}` }}>
      <div className="flex flex-wrap items-center gap-2">
        <span className="text-2xl">{pillar.icon}</span>
        <input
          className={`${input} max-w-xs font-semibold`}
          value={pillar.title}
          onChange={(e) => onChange({ ...pillar, title: e.target.value })}
        />
        <span className="ml-auto text-[11px] text-slate-500">{pillar.clicks} clicks recorded</span>
        <button onClick={() => onMove(-1)} className={`${btn} bg-white/10 text-slate-300 hover:bg-white/20`}>↑</button>
        <button onClick={() => onMove(1)} className={`${btn} bg-white/10 text-slate-300 hover:bg-white/20`}>↓</button>
      </div>

      <div className="mt-3 grid gap-3 sm:grid-cols-2">
        <div>
          <label className={label}>Tagline</label>
          <input className={input} value={pillar.tagline} onChange={(e) => onChange({ ...pillar, tagline: e.target.value })} />
        </div>
        <div>
          <label className={label}>Icon (emoji)</label>
          <input className={input} value={pillar.icon} onChange={(e) => onChange({ ...pillar, icon: e.target.value })} />
        </div>
        <div className="sm:col-span-2">
          <label className={label}>Description</label>
          <textarea rows={2} className={input} value={pillar.description} onChange={(e) => onChange({ ...pillar, description: e.target.value })} />
        </div>
        <div>
          <label className={label}>Card image URL (optional, replaces icon)</label>
          <input className={input} value={pillar.image ?? ""} onChange={(e) => onChange({ ...pillar, image: e.target.value || undefined })} />
        </div>
        <div>
          <label className={label}>Accent color</label>
          <input type="color" className="h-9 w-full cursor-pointer rounded-lg border border-white/10 bg-slate-900" value={pillar.color} onChange={(e) => onChange({ ...pillar, color: e.target.value })} />
        </div>
        <div className="sm:col-span-2">
          <label className={label}>
            Popularity score: <span style={{ color: pillar.color }}>{pillar.score}</span>
          </label>
          <div className="flex items-center gap-3">
            <button onClick={() => onChange({ ...pillar, score: Math.max(0, pillar.score - 5) })} className={`${btn} bg-white/10 text-slate-300 hover:bg-white/20`}>−5</button>
            <input
              type="range"
              min={0}
              max={100}
              value={pillar.score}
              onChange={(e) => onChange({ ...pillar, score: Number(e.target.value) })}
              className="flex-1"
              style={{ accentColor: pillar.color }}
            />
            <button onClick={() => onChange({ ...pillar, score: Math.min(100, pillar.score + 5) })} className={`${btn} bg-white/10 text-slate-300 hover:bg-white/20`}>+5</button>
          </div>
        </div>
      </div>
    </div>
  );
}

function CourseEditor({
  course,
  pillars,
  onChange,
  onDelete,
}: {
  course: Course;
  pillars: PortalData["pillars"];
  onChange: (c: Course) => void;
  onDelete: () => void;
}) {
  const [open, setOpen] = useState(false);
  const setLesson = (l: Lesson) =>
    onChange({ ...course, lessons: course.lessons.map((x) => (x.id === l.id ? l : x)) });

  return (
    <div className="rounded-2xl border border-white/10 bg-white/5 p-5">
      <div className="flex flex-wrap items-center gap-2">
        <button onClick={() => setOpen(!open)} className="text-slate-400 hover:text-slate-200" aria-label="Toggle course details">
          {open ? "▾" : "▸"}
        </button>
        <input className={`${input} max-w-xs font-semibold`} value={course.title} onChange={(e) => onChange({ ...course, title: e.target.value })} />
        <select className={`${input} max-w-52`} value={course.pillarId} onChange={(e) => onChange({ ...course, pillarId: e.target.value })}>
          {pillars.map((p) => (
            <option key={p.id} value={p.id}>{p.icon} {p.title}</option>
          ))}
        </select>
        <label className="ml-auto flex items-center gap-2 text-xs text-slate-400">
          <input type="checkbox" checked={course.published} onChange={(e) => onChange({ ...course, published: e.target.checked })} />
          Published
        </label>
        <button onClick={onDelete} className={`${btn} bg-rose-500/20 text-rose-300 hover:bg-rose-500/30`}>Delete</button>
      </div>

      {open && (
        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          <div className="sm:col-span-2">
            <label className={label}>Description</label>
            <textarea rows={2} className={input} value={course.description} onChange={(e) => onChange({ ...course, description: e.target.value })} />
          </div>
          <div>
            <label className={label}>Level</label>
            <select
              className={input}
              value={course.level ?? ""}
              onChange={(e) =>
                onChange({ ...course, level: (e.target.value || undefined) as Course["level"] })
              }
            >
              <option value="">—</option>
              <option>Beginner</option>
              <option>Intermediate</option>
              <option>Advanced</option>
            </select>
          </div>
          <div>
            <label className={label}>Thumbnail URL (optional)</label>
            <input className={input} value={course.thumbnail ?? ""} onChange={(e) => onChange({ ...course, thumbnail: e.target.value || undefined })} />
          </div>
          <div className="sm:col-span-2">
            <label className={label}>External course URL (optional — card links straight out, lessons below are ignored)</label>
            <input className={input} placeholder="https://…" value={course.externalUrl ?? ""} onChange={(e) => onChange({ ...course, externalUrl: e.target.value || undefined })} />
          </div>

          <div className="sm:col-span-2">
            <div className="flex items-center justify-between">
              <label className={label}>Lessons ({course.lessons.length})</label>
              <button
                onClick={() =>
                  onChange({
                    ...course,
                    lessons: [
                      ...course.lessons,
                      { id: `lesson-${Date.now()}`, title: "New lesson", source: "youtube", url: "" },
                    ],
                  })
                }
                className={`${btn} bg-white/10 text-slate-300 hover:bg-white/20`}
              >
                + Add lesson
              </button>
            </div>
            <div className="mt-2 space-y-2">
              {course.lessons.map((lesson) => (
                <div key={lesson.id} className="grid gap-2 rounded-lg border border-white/10 p-3 sm:grid-cols-[1fr_8rem_1fr_4rem_auto]">
                  <input className={input} placeholder="Lesson title" value={lesson.title} onChange={(e) => setLesson({ ...lesson, title: e.target.value })} />
                  <select className={input} value={lesson.source} onChange={(e) => setLesson({ ...lesson, source: e.target.value as VideoSource })}>
                    {SOURCES.map((s) => (
                      <option key={s} value={s}>{s}</option>
                    ))}
                  </select>
                  <input className={input} placeholder="Video / page URL" value={lesson.url} onChange={(e) => setLesson({ ...lesson, url: e.target.value })} />
                  <input
                    className={input}
                    placeholder="min"
                    type="number"
                    value={lesson.durationMin ?? ""}
                    onChange={(e) =>
                      setLesson({ ...lesson, durationMin: e.target.value ? Number(e.target.value) : undefined })
                    }
                  />
                  <button
                    onClick={() => onChange({ ...course, lessons: course.lessons.filter((x) => x.id !== lesson.id) })}
                    className={`${btn} bg-rose-500/20 text-rose-300 hover:bg-rose-500/30`}
                  >
                    ✕
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
