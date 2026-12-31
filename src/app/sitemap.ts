import type { MetadataRoute } from "next";
import { ROLES, isActiveTeamKey } from "@/lib/roles";
import { prisma } from "@/lib/prisma";
import { SITE_URL } from "@/lib/site";

// New videos should reach Google without waiting for a deploy.
export const dynamic = "force-dynamic";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const videos = await prisma.libraryVideo.findMany({
    where: { status: "PUBLISHED" },
    select: { id: true, updatedAt: true, promotional: true, subject: { select: { slug: true, active: true } } },
    orderBy: { publishedAt: "desc" },
  });
  const newest = new Map<string, Date>();
  for (const video of videos) {
    if (video.promotional || !video.subject.active) continue;
    const seen = newest.get(video.subject.slug);
    if (!seen || seen < video.updatedAt) newest.set(video.subject.slug, video.updatedAt);
  }
  return [
    { url: SITE_URL, priority: 1 },
    ...["/videos", "/exams", "/join", "/about", "/apply", "/register"].map((path) => ({ url: `${SITE_URL}${path}`, priority: 0.8 })),
    ...[...newest].map(([slug, lastModified]) => ({ url: `${SITE_URL}/videos/${slug}`, lastModified, priority: 0.9 })),
    ...videos.map((video) => ({ url: `${SITE_URL}/videos/watch/${video.id}`, lastModified: video.updatedAt, priority: 0.7 })),
    ...ROLES.filter((role) => isActiveTeamKey(role.key)).map((role) => ({ url: `${SITE_URL}/join/${role.slug}`, priority: 0.5 })),
  ];
}
