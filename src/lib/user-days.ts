import "server-only";
import { prisma } from "@/lib/prisma";
import { addDays, todayKey } from "@/lib/exam-dates";
import { streakOf } from "@/lib/study-plan";

/** Study days come from videos a signed-in student opened. */
export const WATCHED = "watched";

export async function studyStreak(userId: string) {
  const today = todayKey();
  const events = await prisma.videoEvent
    .findMany({
      where: { userId, action: WATCHED },
      select: { createdAt: true },
      orderBy: { createdAt: "desc" },
      take: 400,
    })
    .catch((err) => {
      // A streak isn't worth losing the whole dashboard over.
      console.error("[studyStreak]", err);
      return [];
    });
  const days = new Set(events.map((event) => todayKey(event.createdAt)));
  return {
    streak: streakOf(days, today),
    /** The last seven days, oldest first. */
    week: Array.from({ length: 7 }, (_, i) => {
      const day = addDays(today, i - 6);
      return { day, on: days.has(day) };
    }),
  };
}
