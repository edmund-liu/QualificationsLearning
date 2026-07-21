import Link from "next/link";
import { notFound } from "next/navigation";
import { courseIsPaid } from "@/lib/portal/commerce";
import { loadPortal } from "@/lib/portal/store";

export const dynamic = "force-dynamic";

export default async function PillarPage({
  params,
}: {
  params: Promise<{ pillarId: string }>;
}) {
  const { pillarId } = await params;
  const data = await loadPortal();
  const pillar = data.pillars.find((p) => p.id === pillarId);
  if (!pillar) notFound();

  const courses = data.courses
    .filter((c) => c.pillarId === pillar.id && c.published)
    .sort((a, b) => a.order - b.order);

  const money = (c: number) =>
    new Intl.NumberFormat("en-SG", {
      style: "currency",
      currency: data.commerce.currency.toUpperCase(),
    }).format(c / 100);

  return (
    <div
      className="min-h-dvh text-slate-100"
      style={{ backgroundColor: data.brand.background }}
    >
      <div
        className="h-1.5 w-full"
        style={{ background: `linear-gradient(to right, ${pillar.color}, transparent)` }}
      />
      <div className="mx-auto max-w-4xl px-4 py-8 sm:px-6">
        <Link href="/portal" className="text-sm text-slate-400 hover:text-slate-200">
          ← Back to portal
        </Link>

        <header className="mt-6 flex items-start gap-4">
          <span
            className="grid h-14 w-14 shrink-0 place-items-center rounded-xl text-3xl"
            style={{ backgroundColor: `${pillar.color}22` }}
          >
            {pillar.icon}
          </span>
          <div>
            <h1 className="text-2xl font-bold sm:text-3xl">{pillar.title}</h1>
            <p className="mt-1 text-sm text-slate-400">{pillar.description}</p>
          </div>
        </header>

        <div className="mt-8 grid gap-4 sm:grid-cols-2">
          {courses.length === 0 && (
            <p className="col-span-full rounded-xl border border-dashed border-white/15 p-8 text-center text-sm text-slate-500">
              Courses for this pillar are coming soon.
            </p>
          )}
          {courses.map((course) => {
            const price = courseIsPaid(data, course)
              ? money(course.priceCents!)
              : undefined;
            return course.externalUrl ? (
              <a
                key={course.id}
                href={course.externalUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="group rounded-xl border border-white/10 bg-white/5 p-5 transition hover:border-white/25"
              >
                <CourseCardBody course={course} color={pillar.color} price={price} external />
              </a>
            ) : (
              <Link
                key={course.id}
                href={`/portal/course/${course.id}`}
                className="group rounded-xl border border-white/10 bg-white/5 p-5 transition hover:border-white/25"
              >
                <CourseCardBody course={course} color={pillar.color} price={price} />
              </Link>
            );
          })}
        </div>
      </div>
    </div>
  );
}

function CourseCardBody({
  course,
  color,
  price,
  external = false,
}: {
  course: { title: string; description: string; thumbnail?: string; level?: string; lessons: unknown[] };
  color: string;
  price?: string;
  external?: boolean;
}) {
  return (
    <>
      {course.thumbnail && (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={course.thumbnail}
          alt=""
          className="mb-3 h-32 w-full rounded-lg object-cover"
        />
      )}
      <div className="flex items-center gap-2 text-[11px]">
        {price && (
          <span className="rounded-full bg-white/10 px-2 py-0.5 font-semibold text-slate-200">
            {price}
          </span>
        )}
        {course.level && (
          <span
            className="rounded-full px-2 py-0.5 font-medium"
            style={{ backgroundColor: `${color}22`, color }}
          >
            {course.level}
          </span>
        )}
        <span className="text-slate-500">
          {external ? "External course ↗" : `${course.lessons.length} lesson${course.lessons.length === 1 ? "" : "s"}`}
        </span>
      </div>
      <h2 className="mt-2 font-semibold text-slate-100 group-hover:text-white">
        {course.title}
      </h2>
      <p className="mt-1 line-clamp-3 text-xs leading-relaxed text-slate-400">
        {course.description}
      </p>
    </>
  );
}
