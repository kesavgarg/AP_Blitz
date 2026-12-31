import Link from "next/link";
import { getSessionUser } from "@/lib/auth";
import { listSubjects } from "@/lib/catalog";
import { prisma } from "@/lib/prisma";
import { SubjectCard } from "@/components/public/subject-card";
import { VideoCard } from "@/components/public/video-card";
import { BlitzerPrompt } from "@/components/public/blitzer-prompt";
import { PROMOTIONAL_LOGO, SUBJECT_LOGOS } from "@/lib/subjects";

export const dynamic = "force-dynamic";
export const metadata = {
  title: "Free AP review videos",
  description: "Short, free AP review videos sorted by class and unit. Made by students, for students.",
  alternates: { canonical: "/videos" },
};

export default async function VideosPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; subject?: string }>;
}) {
  const { q, subject } = await searchParams;
  const query = (q || "").trim();
  const [subjects, user] = await Promise.all([listSubjects(), getSessionUser()]);
  const offered = subjects.filter((item) => item.videoCount > 0);
  const searching = Boolean(query || subject);
  const current = subjects.find((item) => item.slug === subject);
  const publishedWhere = {
    status: "PUBLISHED" as const,
    ...(subject ? { subject: { slug: subject } } : {}),
    ...(query
      ? {
          OR: [
            { title: { contains: query, mode: "insensitive" as const } },
            { description: { contains: query, mode: "insensitive" as const } },
            { unit: { contains: query, mode: "insensitive" as const } },
            { tags: { contains: query, mode: "insensitive" as const } },
            { subject: { name: { contains: query, mode: "insensitive" as const } } },
          ],
        }
      : {}),
  };
  const [recent, popularRaw, continueWatching, promoCount] = await Promise.all([
    prisma.libraryVideo.findMany({
      where: publishedWhere,
      include: { subject: true },
      orderBy: { publishedAt: "desc" },
      take: searching ? 48 : 12,
    }),
    prisma.libraryVideo.findMany({
      where: { status: "PUBLISHED", viewCount: { gt: 0 } },
      include: { subject: true },
      orderBy: { viewCount: "desc" },
      take: 6,
    }),
    user?.role === "BLITZER"
      ? prisma.watchProgress.findMany({
          where: { userId: user.id, video: { status: "PUBLISHED" } },
          include: { video: { include: { subject: true } } },
          orderBy: { updatedAt: "desc" },
          take: 6,
        })
      : Promise.resolve([]),
    prisma.libraryVideo.count({ where: { status: "PUBLISHED", promotional: true } }),
  ]);

  return (
    <BlitzerPrompt ask={user?.role !== "BLITZER"} limited={!user}>
    <div className="mx-auto max-w-6xl px-4 pb-20 pt-8">
      <h1 className="font-display text-5xl leading-none">Watch AP videos</h1>
      <p className="mt-3 max-w-2xl text-paper/70">
        Pick a class, or search for the topic you’re stuck on.
      </p>
      {!user ? (
        <p className="mt-4 rounded-2xl border border-white/10 bg-black/40 px-4 py-3 text-sm">
          <Link href="/register" className="font-semibold text-volt">Become a Blitzer</Link> to save videos, pick your classes, and request topics. Guests can watch one video.
        </p>
      ) : null}

      <form className="mt-6 flex flex-col gap-3 sm:flex-row" action="/videos">
        <label className="sr-only" htmlFor="video-search">Search videos</label>
        <input
          id="video-search"
          name="q"
          defaultValue={query}
          placeholder="Search titles, units, tags"
          className="w-full rounded-full border border-white/10 bg-black/50 px-5 py-3 outline-none"
        />
        <button className="rounded-full bg-volt px-5 py-3 font-semibold text-ink">Search</button>
      </form>

      <div className="mt-4 flex gap-2 overflow-x-auto pb-2">
        <Link href="/videos" className={`shrink-0 rounded-full px-3 py-1.5 text-sm ${!subject ? "bg-volt text-ink" : "border border-white/15"}`}>
          All subjects
        </Link>
        {offered.map((item) => (
          <Link
            key={item.id}
            href={`/videos?subject=${item.slug}${query ? `&q=${encodeURIComponent(query)}` : ""}`}
            className="shrink-0 rounded-full px-3 py-1.5 text-sm font-semibold"
            style={
              subject === item.slug
                ? { backgroundColor: item.color, color: item.ink }
                : { border: `1px solid ${item.color}`, color: item.color }
            }
          >
            {item.shortName}
          </Link>
        ))}
      </div>

      {searching ? (
        <section className="mt-10" aria-live="polite">
          <h2 className="font-display text-3xl">
            {recent.length ? (query ? `Videos about “${query}”` : (current?.name ?? "Videos")) : "Nothing on that yet."}
          </h2>
          {recent.length ? (
            <div data-stagger className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {recent.map((video) => (
                <VideoCard key={video.id} video={video} />
              ))}
            </div>
          ) : (
            <div className="mt-3 max-w-xl text-paper/70">
              <p>{user?.role === "BLITZER" ? "Tell us what you're stuck on and we'll put it on the list to film." : "Try a shorter word, or make a free account to request the topic."}</p>
              <Link href={user?.role === "BLITZER" ? "/student/requests" : "/register"} className="velour mt-4">
                {user?.role === "BLITZER" ? "Request a video" : "Make an account"}
              </Link>
            </div>
          )}
        </section>
      ) : null}

      <section className="mt-10">
        <h2 className="font-display text-3xl">Browse subjects</h2>
        {offered.length ? (
          <div data-stagger className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {offered.map((item) => (
              <SubjectCard
                key={item.id}
                href={`/videos/${item.slug}`}
                name={item.name}
                color={item.color}
                ink={item.ink}
                icon={item.icon}
                count={item.videoCount}
                logo={SUBJECT_LOGOS[item.slug]}
              />
            ))}
            <SubjectCard
              href="/videos/promotional"
              name="Promotional"
              color="#111111"
              ink="#f5f5f3"
              icon="book"
              count={promoCount}
              logo={PROMOTIONAL_LOGO}
            />
          </div>
        ) : (
          <p className="mt-4 text-sm text-muted">No published videos match that yet.</p>
        )}
      </section>

      {continueWatching.length ? (
        <section className="mt-12">
          <h2 className="font-display text-3xl">Continue watching</h2>
          <div data-stagger className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {continueWatching.map((row) => (
              <VideoCard key={row.id} video={row.video} />
            ))}
          </div>
        </section>
      ) : null}

      {recent.length && !searching ? (
        <section className="mt-12">
          <h2 className="font-display text-3xl">Recently added</h2>
          <div data-stagger className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {recent.map((video) => (
              <VideoCard key={video.id} video={video} />
            ))}
          </div>
        </section>
      ) : null}

      {popularRaw.length && !searching ? (
        <section className="mt-12">
          <h2 className="font-display text-3xl">Popular</h2>
          <div data-stagger className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {popularRaw.map((video) => (
              <VideoCard key={video.id} video={video} />
            ))}
          </div>
        </section>
      ) : null}
    </div>
    </BlitzerPrompt>
  );
}
