import Link from "next/link";
import { notFound } from "next/navigation";
import VideoPlayer from "@/components/portal/VideoPlayer";
import { loadPortal } from "@/lib/portal/store";

export const dynamic = "force-dynamic";

export default async function CoursePage({
  params,
}: {
  params: Promise<{ courseId: string }>;
}) {
  const { courseId } = await params;
  const data = await loadPortal();
  const course = data.courses.find((c) => c.id === courseId && c.published);
  if (!course) notFound();
  const pillar = data.pillars.find((p) => p.id === course.pillarId);
  const accent = pillar?.color ?? "#38bdf8";

  return (
    <div className="min-h-dvh bg-slate-950 text-slate-100">
      <div
        className="h-1.5 w-full"
        style={{ background: `linear-gradient(to right, ${accent}, transparent)` }}
      />
      <div className="mx-auto max-w-3xl px-4 py-8 sm:px-6">
        <Link
          href={pillar ? `/portal/${pillar.id}` : "/portal"}
          className="text-sm text-slate-400 hover:text-slate-200"
        >
          ← {pillar ? pillar.title : "Back to portal"}
        </Link>

        <h1 className="mt-4 text-2xl font-bold sm:text-3xl">{course.title}</h1>
        <p className="mt-2 text-sm text-slate-400">{course.description}</p>

        <div className="mt-6">
          <VideoPlayer lessons={course.lessons} accent={accent} />
        </div>
      </div>
    </div>
  );
}
