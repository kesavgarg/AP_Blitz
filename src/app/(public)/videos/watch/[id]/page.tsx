import type { Metadata } from "next";
import Link from "next/link";
import { cache } from "react";
import { cookies } from "next/headers";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { getSessionUser } from "@/lib/auth";
import { WatchPlayer } from "@/components/public/watch-player";
import { ViewRecorder } from "@/components/public/view-recorder";
import { BlitzerPrompt } from "@/components/public/blitzer-prompt";
import { ShareButton } from "@/components/public/share-button";
import { GuestWatchClaim, RegisterToWatchMore } from "@/components/public/guest-watch";
import { SubmitButton } from "@/components/ui/submit-button";
import { toggleSavedVideoAction } from "@/actions/student";
import { countdown, daysBetween, examFor, todayKey } from "@/lib/exam-dates";
import { formatStampDay } from "@/lib/eastern";
import { byUnit, shortTitle, unitLabel, unitOf } from "@/lib/script-order";
import { shareImage, SITE_URL } from "@/lib/site";
import { formatTimestamp, youtubeThumb } from "@/lib/videos";
import { youtubeIdFromUrl } from "@/lib/utils";
import { GUEST_VIDEO_COOKIE, guestVideoFromCookie } from "@/lib/guest-watch";

export const dynamic = "force-dynamic";

const getVideo = cache((id: string) =>
  prisma.libraryVideo.findFirst({
    where: { id, status: "PUBLISHED" },
    include: { subject: true, chapters: { orderBy: [{ sortOrder: "asc" }, { seconds: "asc" }] } },
  }),
);

function describe(video: { title: string; description: string; subject: { name: string } }) {
  return video.description || `${video.title}: a short ${video.subject.name} review video, made by students who took the class.`;
}

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const video = await getVideo((await params).id);
  if (!video) return {};
  const title = `${video.title} (${video.subject.name})`;
  return {
    title,
    description: describe(video),
    alternates: { canonical: `/videos/watch/${video.id}` },
    openGraph: { type: "video.other", siteName: "AP Blitz", title, description: describe(video), images: [shareImage(video.promotional ? null : video.subject.slug)] },
  };
}

export default async function WatchPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const [video, user] = await Promise.all([getVideo(id), getSessionUser()]);
  if (!video) notFound();
  const guestVideo = user ? null : guestVideoFromCookie((await cookies()).get(GUEST_VIDEO_COOKIE)?.value);
  const blocked = Boolean(guestVideo && guestVideo !== video.id);
  const student = user?.role === "BLITZER" ? user : null;
  const mine = student ? { userId_videoId: { userId: student.id, videoId: video.id } } : null;
  const [saved, progress, siblings] = await Promise.all([
    mine ? prisma.savedVideo.findUnique({ where: mine }) : null,
    mine ? prisma.watchProgress.findUnique({ where: mine }) : null,
    prisma.libraryVideo.findMany({
      where: { status: "PUBLISHED", promotional: video.promotional, ...(video.promotional ? {} : { subjectId: video.subjectId }) },
      select: { id: true, title: true, unit: true, durationSeconds: true },
    }),
  ]);

  // Up next follows the order the class is taught in, not the order videos were posted.
  const order = siblings.map((row) => ({ ...row, apUnit: row.unit })).sort(byUnit);
  const here = order.findIndex((row) => row.id === video.id);
  const upNext = [...order.slice(here + 1), ...order.slice(0, here)].slice(0, 5);
  const exam = video.promotional ? null : examFor(video.subject.slug);
  const examIn = exam ? daysBetween(todayKey(), exam.date) : -1;

  const youtubeId = youtubeIdFromUrl(video.url);
  const about = {
    "@context": "https://schema.org",
    "@type": "VideoObject",
    name: video.title,
    description: describe(video),
    uploadDate: (video.publishedAt ?? video.createdAt).toISOString(),
    thumbnailUrl: youtubeThumb(video.url) ?? `${SITE_URL}/api/thumb/video/${video.id}`,
    ...(youtubeId ? { embedUrl: `https://www.youtube.com/embed/${youtubeId}` } : { contentUrl: video.url }),
    ...(video.durationSeconds ? { duration: `PT${video.durationSeconds}S` } : {}),
    isFamilyFriendly: true,
    educationalLevel: "Advanced Placement",
    about: video.subject.name,
    publisher: { "@type": "Organization", name: "AP Blitz", url: SITE_URL },
  };

  return (
    <BlitzerPrompt ask={!user} limited={!user} banner={false}>
    <div className="mx-auto max-w-6xl px-4 pb-20 pt-8">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(about).replace(/</g, "\\u003c") }} />
      {blocked ? null : <ViewRecorder videoId={video.id} />}
      <Link href={video.promotional ? "/videos/promotional" : `/videos/${video.subject.slug}`} className="inline-flex items-center gap-2 text-sm font-semibold text-paper/80 hover:text-paper">
        <span aria-hidden="true" className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: video.subject.color }} />
        {video.promotional ? "Promotional" : video.subject.name}
      </Link>
      <h1 className="mt-3 font-display text-4xl leading-[1.04] md:text-5xl">{video.title}</h1>
      <p className="mt-2 text-sm text-paper/60">
        {[
          video.publishedAt ? formatStampDay(video.publishedAt) : null,
          video.durationSeconds ? formatTimestamp(video.durationSeconds) : null,
          video.viewCount ? `${video.viewCount.toLocaleString("en-US")} ${video.viewCount === 1 ? "view" : "views"}` : null,
        ]
          .filter(Boolean)
          .join(" · ")}
      </p>
      {video.description ? <p className="mt-4 max-w-3xl whitespace-pre-line text-paper/80">{video.description}</p> : null}
      <div className="mt-5 flex flex-wrap gap-2">
        {student ? (
          <form action={toggleSavedVideoAction}>
            <input type="hidden" name="videoId" value={video.id} />
            <SubmitButton pendingLabel={saved ? "Removing…" : "Saving…"} className={saved ? "glass rounded-full px-4 py-2 text-sm font-semibold" : "velour !py-2 !text-sm"}>
              {saved ? "Saved. Remove" : "Save video"}
            </SubmitButton>
          </form>
        ) : user ? null : (
          <Link href="/register" className="glass rounded-full px-4 py-2 text-sm font-semibold">
            Make an account to save this
          </Link>
        )}
        <ShareButton title={video.title} path={`/videos/watch/${video.id}`} />
        {blocked ? null : (
          <a href={video.url} target="_blank" rel="noopener noreferrer" className="glass rounded-full px-4 py-2 text-sm font-semibold">
            Open on {video.platform === "youtube" ? "YouTube" : video.platform === "instagram" ? "Instagram" : "its site"}
          </a>
        )}
      </div>
      <div className="mt-8">
        {blocked ? (
          <RegisterToWatchMore />
        ) : (
          <>
            {user ? null : <GuestWatchClaim videoId={video.id} />}
            <WatchPlayer
              key={video.id}
              videoId={video.id}
              title={video.title}
              url={video.url}
              platform={video.platform}
              chapters={video.chapters}
              canSaveProgress={Boolean(student)}
              resumeAt={progress?.positionSeconds ?? 0}
              next={upNext[0] ?? null}
            />
          </>
        )}
      </div>

      {upNext.length ? (
        <section className="mt-14">
          <div className="flex flex-wrap items-baseline justify-between gap-3">
            <h2 className="font-display text-3xl">Keep going</h2>
            {exam && examIn >= 0 ? (
              <Link href="/exams" className="text-sm text-paper/70 underline decoration-volt decoration-2 underline-offset-4">
                Exam: {countdown(examIn)}
              </Link>
            ) : null}
          </div>
          <ol data-stagger className="mt-4 divide-y divide-white/10 rounded-[1.8rem] bg-white/5 px-5">
            {upNext.map((row) => (
              <li key={row.id}>
                <Link href={`/videos/watch/${row.id}`} className="group flex items-center gap-4 py-4">
                  {unitOf(row) ? <span className="w-[5.75rem] shrink-0 whitespace-nowrap font-display text-lg font-bold text-volt">{unitLabel(row)}</span> : null}
                  <span className="min-w-0 flex-1 font-semibold group-hover:text-volt">{unitOf(row) ? shortTitle(row) : row.title}</span>
                  {row.durationSeconds ? <span className="text-sm tabular-nums text-paper/55">{formatTimestamp(row.durationSeconds)}</span> : null}
                </Link>
              </li>
            ))}
          </ol>
        </section>
      ) : null}
    </div>
    </BlitzerPrompt>
  );
}
