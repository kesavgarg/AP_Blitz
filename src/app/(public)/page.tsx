import Link from "next/link";
import { redirect } from "next/navigation";
import { getOrgSettings } from "@/lib/settings";
import { getSessionUser } from "@/lib/auth";
import { VideoEmbed } from "@/components/public/video-embed";
import { SubjectCard } from "@/components/public/subject-card";
import { VideoGallery, type GalleryVideo } from "@/components/public/video-gallery";
import { SilkBackdrop } from "@/components/fx/silk-backdrop";
import { HeroWordmark } from "@/components/fx/hero-wordmark";
import { VelourButton } from "@/components/ui/velour-button";
import { daysBetween, FIRST_EXAM_DAY, todayKey } from "@/lib/exam-dates";
import { SUBJECT_LOGOS } from "@/lib/subjects";
import { listSubjects } from "@/lib/catalog";
import { homeFor } from "@/lib/account-home";
import { instagramEmbedFromUrl, youtubeIdFromUrl } from "@/lib/utils";
import { prisma } from "@/lib/prisma";

function embedFor(url: string) {
  const yt = youtubeIdFromUrl(url);
  return yt ? `https://www.youtube.com/embed/${yt}?autoplay=1` : instagramEmbedFromUrl(url);
}

export default async function HomePage({ searchParams }: { searchParams: Promise<{ view?: string }> }) {
  const [{ view }, user] = await Promise.all([searchParams, getSessionUser()]);
  // Team members who land here (from Google, a bookmark, anywhere) go straight to work.
  // "View public site" links pass ?view=site to skip this.
  if (user && user.role !== "BLITZER" && view !== "site") redirect(homeFor(user.role));

  const [settings, clips, subjects, latest] = await Promise.all([
    getOrgSettings(),
    prisma.showcaseClip.findMany({ orderBy: { sortOrder: "asc" }, take: 8 }),
    listSubjects(),
    prisma.libraryVideo.findMany({
      where: { status: "PUBLISHED" },
      orderBy: { publishedAt: "desc" },
      take: 12,
      select: { id: true, title: true, url: true, unit: true, promotional: true, subject: { select: { shortName: true, color: true } } },
    }),
  ]);
  const offered = subjects.filter((subject) => subject.videoCount > 0);
  const total = offered.reduce((sum, subject) => sum + subject.videoCount, 0);

  const examsIn = daysBetween(todayKey(), FIRST_EXAM_DAY);

  const clipUrls = new Set(clips.map((clip) => clip.url));
  const videos: GalleryVideo[] = [
    ...clips.map((clip) => ({
      id: clip.id,
      title: clip.title,
      label: "Reel",
      cover: `/api/thumb/clip/${clip.id}`,
      embed: embedFor(clip.url),
      href: clip.url,
      color: "#c74a22",
    })),
    ...latest
      .filter((video) => !clipUrls.has(video.url))
      .map((video) => ({
        id: video.id,
        title: video.title,
        label: video.promotional ? "Promo" : video.subject.shortName,
        cover: `/api/thumb/video/${video.id}`,
        embed: embedFor(video.url),
        href: `/videos/watch/${video.id}`,
        color: video.subject.color,
      })),
  ].slice(0, 10);

  return (
    <div>
      <section data-silk-zone className="relative -mt-24 overflow-hidden pt-24">
        <SilkBackdrop />
        <div className="relative mx-auto flex min-h-[calc(100svh-1rem)] max-w-6xl flex-col justify-center px-4 pb-16 pt-6">
          <h1 className="sr-only">AP Blitz: AP review videos made by students, for students</h1>
          <div className="scroll-away">
            <HeroWordmark />
          </div>
          <div data-stagger className="scroll-lag mt-8 grid items-end gap-8 md:grid-cols-[1.2fr_1fr]">
            <p className="font-display text-[1.7rem] font-bold leading-[1.12] text-paper md:text-[2.25rem]">
              The hard parts of your AP classes, explained by students who just took them.
            </p>
            <div className="md:justify-self-end">
              <p className="max-w-sm text-paper/70">
                Short videos, sorted by unit, free to watch.
                {total ? ` ${total} up so far across ${offered.length} ${offered.length === 1 ? "class" : "classes"}.` : ""}
              </p>
              <div className="mt-6 flex flex-wrap items-center gap-4">
                <VelourButton href="/videos" width={206} height={58}>
                  Watch videos
                </VelourButton>
                <Link href="/join" className="glass rounded-full px-6 py-3.5 font-semibold">
                  Join the team
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      {videos.length ? (
        <section id="examples" className="scroll-mt-16 mx-auto max-w-6xl px-4 py-20">
          <h2 className="scroll-slide max-w-2xl font-display text-[2.05rem] leading-[1.05] md:text-5xl">What we post</h2>
          <p className="mt-3 max-w-lg text-paper/65">Scroll or drag the reel. Tap any card to play it here.</p>
          <div className="mt-6">
            <VideoGallery videos={videos} />
          </div>
        </section>
      ) : null}

      <section className="mx-auto max-w-6xl px-4 py-20">
        <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
          <h2 className="scroll-slide font-display text-[2.05rem] leading-[1.05] md:text-5xl">Pick your class</h2>
          <Link href="/videos" className="glass rounded-full px-5 py-2.5 text-sm font-semibold">
            See the full library
          </Link>
        </div>
        {offered.length ? (
          <div data-stagger className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {offered.slice(0, 6).map((subject) => (
              <SubjectCard
                key={subject.id}
                href={`/videos/${subject.slug}`}
                name={subject.name}
                color={subject.color}
                ink={subject.ink}
                icon={subject.icon}
                count={subject.videoCount}
                logo={SUBJECT_LOGOS[subject.slug]}
              />
            ))}
          </div>
        ) : (
          <p className="glass rounded-[1.8rem] p-8 text-paper/70">The first videos are on the way. Check back soon.</p>
        )}
      </section>

      {examsIn > 0 ? (
        <section className="mx-auto max-w-6xl px-4 pb-12">
          <Link href="/exams" className="group flex flex-wrap items-center justify-between gap-x-10 gap-y-5 rounded-[2.2rem] bg-volt p-7 text-[#170a03] md:p-10">
            <span className="font-display text-[2.6rem] font-black leading-[0.95] md:text-7xl">{examsIn} days</span>
            <span className="max-w-md flex-1 basis-72 text-lg leading-snug">
              until the first AP exam. See your date, put it on your calendar, and get a week-by-week plan.
            </span>
            <span className="rounded-full bg-[#170a03] px-6 py-3.5 font-semibold text-paper">Exam countdown</span>
          </Link>
        </section>
      ) : null}

      <section id="video" className="mx-auto max-w-6xl px-4 pb-24 pt-8">
        <div className="scroll-grow glass grid items-center gap-8 rounded-[2.2rem] p-4 md:p-6 lg:grid-cols-[1.15fr_0.85fr]">
          <VideoEmbed url={settings.founderVideoUrl} type={settings.founderVideoType} />
          <div className="px-2 pb-4 lg:pr-6">
            <h2 className="font-display text-4xl leading-[1.02]">Meet {settings.founderName}</h2>
            <p className="mt-2 text-volt">{settings.founderTitle} of AP Blitz</p>
            <p className="mt-4 leading-relaxed text-paper/75">{settings.founderBio}</p>
            <Link href="/about" className="mt-6 inline-block font-semibold text-paper underline decoration-volt decoration-2 underline-offset-4">
              How AP Blitz works
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
