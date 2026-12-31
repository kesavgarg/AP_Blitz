import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { clientIp, rateLimit } from "@/lib/rate-limit";

/** Published videos only: the same things anyone can already see in the library. */
export async function GET(req: NextRequest) {
  const words = (req.nextUrl.searchParams.get("q") ?? "").trim().slice(0, 80).split(/\s+/).filter(Boolean).slice(0, 6);
  if (!words.length) return NextResponse.json({ videos: [] });
  const limited = await rateLimit(`search:${clientIp(req.headers)}`, 120, 60_000);
  if (!limited.ok) return NextResponse.json({ videos: [], error: "Slow down for a moment, then search again." }, { status: 429 });
  const has = (word: string) => ({ contains: word, mode: "insensitive" as const });
  const videos = await prisma.libraryVideo.findMany({
    where: {
      status: "PUBLISHED",
      AND: words.map((word) => ({
        OR: [
          { title: has(word) },
          { description: has(word) },
          { unit: has(word) },
          { tags: has(word) },
          { subject: { OR: [{ name: has(word) }, { shortName: has(word) }] } },
          { chapters: { some: { label: has(word) } } },
        ],
      })),
    },
    select: { id: true, title: true, unit: true, subject: { select: { name: true, color: true } } },
    orderBy: [{ viewCount: "desc" }, { publishedAt: "desc" }],
    take: 8,
  });
  return NextResponse.json(
    { videos: videos.map((video) => ({ id: video.id, title: video.title, unit: video.unit, subject: video.subject.name, color: video.subject.color })) },
    { headers: { "Cache-Control": "public, max-age=30" } },
  );
}
