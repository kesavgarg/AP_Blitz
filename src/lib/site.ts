import { SUBJECTS } from "@/lib/subjects";

/** The public address, with no slash at the end. */
export const SITE_URL = (process.env.APP_URL?.trim() || "https://www.apblitz.com").replace(/\/+$/, "");

/** The picture that shows when someone shares a class or one of its videos. */
export function shareImage(slug?: string | null) {
  // Pictures are made by scripts/make-share-images.ts, one for each class in the list.
  const name = SUBJECTS.some((subject) => subject.slug === slug) ? slug : "ap-blitz";
  return { url: `/share/${name}.jpg`, width: 1200, height: 630 };
}
