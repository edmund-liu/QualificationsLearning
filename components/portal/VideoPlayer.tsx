"use client";

import { useState } from "react";
import type { Lesson } from "@/lib/portal/types";
import { toEmbedUrl } from "@/lib/portal/video";

/**
 * Course playlist player. Renders the selected lesson in the right player for
 * its source — iframe for YouTube/Vimeo/Spotlightr, <video> for self-hosted
 * files, link-out card for external lessons — with a lesson list beneath.
 */
export default function VideoPlayer({
  lessons,
  accent,
}: {
  lessons: Lesson[];
  accent: string;
}) {
  const [index, setIndex] = useState(0);
  const lesson = lessons[index];
  if (!lesson) {
    return (
      <p className="rounded-xl border border-dashed border-white/15 p-8 text-center text-sm text-slate-500">
        Lessons for this course are coming soon.
      </p>
    );
  }

  const embed = toEmbedUrl(lesson.source, lesson.url);

  return (
    <div>
      <div className="overflow-hidden rounded-xl border border-white/10 bg-black">
        {!embed ? (
          <div className="grid aspect-video place-items-center p-6 text-center text-sm text-slate-500">
            This lesson&apos;s video link is invalid — fix it in the admin panel.
          </div>
        ) : lesson.source === "file" ? (
          <video
            key={lesson.id}
            src={embed}
            controls
            playsInline
            className="aspect-video w-full"
          />
        ) : lesson.source === "external" ? (
          <div className="grid aspect-video place-items-center p-6 text-center">
            <div>
              <p className="text-sm text-slate-400">
                This lesson is hosted on an external site.
              </p>
              <a
                href={embed}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-4 inline-block rounded-lg px-4 py-2 text-sm font-semibold text-slate-900"
                style={{ backgroundColor: accent }}
              >
                Open lesson ↗
              </a>
            </div>
          </div>
        ) : (
          <iframe
            key={lesson.id}
            src={embed}
            title={lesson.title}
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; fullscreen"
            allowFullScreen
            className="aspect-video w-full"
          />
        )}
      </div>

      <h2 className="mt-4 font-semibold text-slate-100">
        {index + 1}. {lesson.title}
      </h2>
      {lesson.description && (
        <p className="mt-1 text-sm text-slate-400">{lesson.description}</p>
      )}

      <ol className="mt-6 space-y-2">
        {lessons.map((l, i) => (
          <li key={l.id}>
            <button
              onClick={() => setIndex(i)}
              className={`flex w-full items-center gap-3 rounded-lg border px-4 py-3 text-left text-sm transition ${
                i === index
                  ? "border-white/25 bg-white/10 text-slate-100"
                  : "border-white/10 bg-white/5 text-slate-400 hover:border-white/20"
              }`}
            >
              <span
                className="grid h-6 w-6 shrink-0 place-items-center rounded-full text-[11px] font-bold"
                style={
                  i === index
                    ? { backgroundColor: accent, color: "#0f172a" }
                    : { backgroundColor: "rgba(255,255,255,0.1)" }
                }
              >
                {i + 1}
              </span>
              <span className="flex-1">{l.title}</span>
              <span className="text-[11px] uppercase tracking-wide text-slate-500">
                {l.source}
                {l.durationMin ? ` · ${l.durationMin}m` : ""}
              </span>
            </button>
          </li>
        ))}
      </ol>
    </div>
  );
}
