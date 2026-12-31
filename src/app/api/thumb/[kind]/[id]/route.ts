import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { instagramEmbedFromUrl, youtubeIdFromUrl } from "@/lib/utils";

/**
 * Cover picture for a homepage video, served from our own domain so the gallery
 * can draw it. It only looks up links already saved in the database; it never
 * fetches an address that came in with the request.
 */
const IMAGE_HOSTS = /(^|\.)(ytimg\.com|cdninstagram\.com|fbcdn\.net)$/;

async function fetchImage(url: string) {
  const parsed = new URL(url);
  if (parsed.protocol !== "https:" || !IMAGE_HOSTS.test(parsed.hostname)) return null;
  const res = await fetch(parsed, { signal: AbortSignal.timeout(7000), redirect: "error" }).catch(() => null);
  const type = res?.headers.get("content-type") ?? "";
  if (!res?.ok || !/^image\/(jpeg|png|webp)/.test(type)) return null;
  return { body: await res.arrayBuffer(), type };
}

async function coverFor(url: string) {
  const yt = youtubeIdFromUrl(url);
  if (yt) {
    return (
      (await fetchImage(`https://i.ytimg.com/vi/${yt}/oardefault.jpg`)) ??
      (await fetchImage(`https://i.ytimg.com/vi/${yt}/hqdefault.jpg`))
    );
  }
  const embed = instagramEmbedFromUrl(url);
  if (!embed) return null;
  const page = await fetch(`${embed}/captioned/`, {
    headers: { "User-Agent": "Mozilla/5.0" },
    signal: AbortSignal.timeout(7000),
  }).catch(() => null);
  if (!page?.ok) return null;
  const html = await page.text();
  const src = html.match(/class="EmbeddedMediaImage"[^>]*?\ssrc="([^"]+)"/)?.[1];
  return src ? fetchImage(src.replaceAll("&amp;", "&")) : null;
}

export async function GET(_req: Request, ctx: { params: Promise<{ kind: string; id: string }> }) {
  const { kind, id } = await ctx.params;
  const row =
    kind === "clip"
      ? await prisma.showcaseClip.findUnique({ where: { id }, select: { url: true } })
      : kind === "video"
        ? await prisma.libraryVideo.findFirst({ where: { id, status: "PUBLISHED" }, select: { url: true } })
        : null;
  if (!row) return new NextResponse(null, { status: 404 });
  const cover = await coverFor(row.url).catch(() => null);
  if (!cover) {
    // Try again in a few minutes; the gallery paints a titled card meanwhile.
    return new NextResponse(null, { status: 404, headers: { "Cache-Control": "public, s-maxage=300" } });
  }
  return new NextResponse(cover.body, {
    headers: {
      "Content-Type": cover.type,
      "Cache-Control": "public, max-age=3600, s-maxage=86400, stale-while-revalidate=604800",
    },
  });
}
