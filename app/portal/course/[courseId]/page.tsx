import { cookies } from "next/headers";
import Link from "next/link";
import { notFound } from "next/navigation";
import Paywall from "@/components/portal/Paywall";
import UserMenu from "@/components/portal/UserMenu";
import VideoPlayer from "@/components/portal/VideoPlayer";
import { hasAccess } from "@/lib/portal/commerce";
import { loadPortal } from "@/lib/portal/store";
import { SESSION_COOKIE, sessionUserFromCookie } from "@/lib/portal/users";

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
  const accent = pillar?.color ?? data.brand.accent;

  const cookieStore = await cookies();
  const user = await sessionUserFromCookie(cookieStore.get(SESSION_COOKIE)?.value);
  const unlocked = hasAccess(data, course, user);

  return (
    <div
      className="min-h-dvh text-slate-100"
      style={{ backgroundColor: data.brand.background }}
    >
      <div
        className="h-1.5 w-full"
        style={{ background: `linear-gradient(to right, ${accent}, transparent)` }}
      />
      <div className="mx-auto max-w-3xl px-4 py-8 sm:px-6">
        <div className="flex items-center justify-between gap-3">
          <Link
            href={pillar ? `/portal/${pillar.id}` : "/portal"}
            className="text-sm text-slate-400 hover:text-slate-200"
          >
            ← {pillar ? pillar.title : "Back to portal"}
          </Link>
          <UserMenu accent={data.brand.accent} />
        </div>

        <h1 className="mt-4 text-2xl font-bold sm:text-3xl">{course.title}</h1>
        <p className="mt-2 text-sm text-slate-400">{course.description}</p>

        <div className="mt-6">
          {unlocked ? (
            <VideoPlayer lessons={course.lessons} accent={accent} />
          ) : (
            <Paywall
              signedIn={user !== null}
              commerce={data.commerce}
              accent={data.brand.accent}
              course={{
                id: course.id,
                title: course.title,
                priceCents: course.priceCents,
              }}
              pillar={
                pillar
                  ? {
                      id: pillar.id,
                      title: pillar.title,
                      bundlePriceCents: pillar.bundlePriceCents,
                    }
                  : undefined
              }
            />
          )}
        </div>
      </div>
    </div>
  );
}
