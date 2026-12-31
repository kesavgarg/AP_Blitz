import type { Metadata } from "next";
import Link from "next/link";
import { cache } from "react";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { getSessionUser } from "@/lib/auth";
import { bootCatalog } from "@/lib/catalog";
import { VideoCard } from "@/components/public/video-card";
import { BlitzerPrompt } from "@/components/public/blitzer-prompt";
import { ExamChip } from "@/components/public/exam-chip";
import { ShareButton } from "@/components/public/share-button";
import { SubmitButton } from "@/components/ui/submit-button";
import { toggleClassAction } from "@/actions/student";
import { examFor, longDay } from "@/lib/exam-dates";
import { byUnit, unitOf } from "@/lib/script-order";
import { shareImage } from "@/lib/site";
import { cn } from "@/lib/utils";

export const dynamic = "force-dynamic";

const getSubject = cache(async (slug: string) => {
  await bootCatalog();
  return prisma.apSubject.findFirst({ where: { slug, active: true } });
});

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const subject = await getSubject((await params).slug);
  if (!subject) return {};
  const exam = examFor(subject.slug);
  const title = `${subject.name} review videos`;
  const description = `Free ${subject.name} videos sorted by unit, explained by students who took the class.${exam ? ` The ${exam.date.slice(0, 4)} exam is ${longDay(exam.date)}.` : ""}`;
  return {
    title,
    description,
    alternates: { canonical: `/videos/${subject.slug}` },
    openGraph: { type: "website", siteName: "AP Blitz", title, description, images: [shareImage(subject.slug)] },
  };
}

export default async function SubjectVideosPage({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ q?: string; unit?: string }>;
}) {
  const [{ slug }, { q, unit }, user] = await Promise.all([params, searchParams, getSessionUser()]);
  const subject = await getSubject(slug);
  if (!subject) notFound();
  const query = (q || "").trim();
  const student = user?.role === "BLITZER" ? user : null;
  const [all, watched, enrolled] = await Promise.all([
    prisma.libraryVideo.findMany({
      where: { status: "PUBLISHED", promotional: false, subjectId: subject.id },
      include: { subject: true },
      orderBy: { publishedAt: "desc" },
    }),
    student ? prisma.watchProgress.findMany({ where: { userId: student.id, video: { subjectId: subject.id } }, select: { videoId: true } }) : [],
    student ? prisma.studentClass.findUnique({ where: { userId_subjectId: { userId: student.id, subjectId: subject.id } } }) : null,
  ]);
  const seen = new Set(watched.map((row) => row.videoId));

  // "5.1", "Unit 5" and "Unit 5 Topic 2" all belong under Unit 5.
  const groupOf = (video: (typeof all)[number]) => {
    const found = unitOf({ title: video.title, apUnit: video.unit });
    return found ? `Unit ${found[0]}` : "More videos";
  };
  const sorted = all.map((video) => ({ video, title: video.title, apUnit: video.unit })).sort(byUnit).map((row) => row.video);
  const units = [...new Set(sorted.map(groupOf))];
  const text = (video: (typeof all)[number]) => `${video.title} ${video.description} ${video.unit ?? ""} ${video.tags ?? ""}`.toLowerCase();
  const shown = sorted.filter(
    (video) => (!unit || groupOf(video) === unit || video.unit === unit) && query.toLowerCase().split(/\s+/).every((word) => text(video).includes(word)),
  );
  const groups = units.map((name) => ({ name, videos: shown.filter((video) => groupOf(video) === name) })).filter((group) => group.videos.length);

  return (
    <BlitzerPrompt ask={user?.role !== "BLITZER"} limited={!user}>
      <div className="mx-auto max-w-6xl px-4 pb-20 pt-8">
        <Link href="/videos" className="text-sm text-paper/70 hover:text-paper">
          All videos
        </Link>
        <div className="mt-4 rounded-[2rem] p-6 md:p-9" style={{ backgroundColor: subject.color, color: subject.ink }}>
          <h1 className="font-display text-4xl leading-[1] md:text-6xl">{subject.name}</h1>
          <p className="mt-3 opacity-80">
            {all.length} {all.length === 1 ? "video" : "videos"}
            {student && all.length ? `. You've opened ${all.filter((video) => seen.has(video.id)).length}.` : ""}
          </p>
          <div className="mt-6 flex flex-wrap items-center gap-2">
            <ExamChip slug={subject.slug} className="bg-black/18" />
            {student ? (
              <form action={toggleClassAction}>
                <input type="hidden" name="subjectId" value={subject.id} />
                <SubmitButton className="rounded-full bg-black/18 px-4 py-2 text-sm font-semibold" pendingLabel="Saving…">
                  {enrolled ? "In my classes. Remove" : "Add to my classes"}
                </SubmitButton>
              </form>
            ) : null}
          </div>
        </div>

        {all.length ? (
          <>
            <form className="mt-6 flex gap-3" action={`/videos/${subject.slug}`} role="search">
              <input
                name="q"
                type="search"
                defaultValue={query}
                aria-label={`Search ${subject.name}`}
                placeholder={`Search ${subject.shortName}`}
                className="min-w-0 flex-1 rounded-full border border-white/10 bg-black/50 px-5 py-3"
              />
              <button className="velour">Search</button>
            </form>
            {units.length > 1 ? (
              <nav aria-label="Units" className="mt-4 flex flex-wrap gap-2">
                {[null, ...units].map((name) => {
                  const on = name === (unit ?? null) && !query;
                  return (
                    <Link
                      key={name ?? "all"}
                      href={name ? `/videos/${subject.slug}?unit=${encodeURIComponent(name)}` : `/videos/${subject.slug}`}
                      aria-current={on ? "page" : undefined}
                      scroll={false}
                      className={cn("rounded-full px-4 py-2 text-sm font-semibold", on ? "bg-paper text-ink" : "bg-white/8 hover:bg-white/14")}
                    >
                      {name ?? "All units"}
                    </Link>
                  );
                })}
              </nav>
            ) : null}
          </>
        ) : null}

        {groups.map((group) => (
          <section key={group.name} className="mt-10">
            {units.length > 1 ? <h2 className="font-display text-3xl">{group.name}</h2> : null}
            <div data-stagger className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {group.videos.map((video) => (
                <VideoCard key={video.id} video={video} seen={seen.has(video.id)} />
              ))}
            </div>
          </section>
        ))}

        {!groups.length ? (
          <div className="glass mt-8 rounded-[2rem] p-8">
            <p className="font-display text-2xl">{query || unit ? "Nothing matches that yet." : "No videos in this class yet."}</p>
            <p className="mt-2 max-w-lg text-paper/70">
              {student ? "Tell us what you're stuck on and we'll put it on the list to film." : "Make a free account to request the topic you need."}
            </p>
            <div className="mt-5 flex flex-wrap gap-3">
              <Link href={student ? "/student/requests" : "/register"} className="velour">
                {student ? "Request a video" : "Make an account"}
              </Link>
              {query || unit ? (
                <Link href={`/videos/${subject.slug}`} className="glass rounded-full px-5 py-2.5 text-sm font-semibold">
                  Show all {subject.shortName} videos
                </Link>
              ) : null}
            </div>
          </div>
        ) : null}

        {all.length ? (
          <div className="mt-12">
            <ShareButton title={`${subject.name} videos on AP Blitz`} path={`/videos/${subject.slug}`} />
          </div>
        ) : null}
      </div>
    </BlitzerPrompt>
  );
}
