import "server-only";
import { cache } from "react";
import { prisma } from "@/lib/prisma";
import type { SessionUser } from "@/lib/auth";

/** Change this to show the welcome slideshow to everyone again. */
const WELCOME_KEY = "welcome-tour:2027";

const hasSeenWelcome = cache(async (userId: string) =>
  Boolean(
    await prisma.notification.findUnique({
      where: { userId_dedupeKey: { userId, dedupeKey: WELCOME_KEY } },
      select: { id: true },
    }),
  ),
);

/** True until a team member finishes the slideshow once. Students and "view as" never see it. */
export async function needsWelcome(user: Pick<SessionUser, "id" | "role" | "viewingAs">) {
  if (user.role === "BLITZER" || user.viewingAs) return false;
  return !(await hasSeenWelcome(user.id));
}

export async function markWelcomeSeen(userId: string) {
  await prisma.notification.upsert({
    where: { userId_dedupeKey: { userId, dedupeKey: WELCOME_KEY } },
    update: {},
    create: {
      userId,
      title: "You finished the welcome tour",
      body: "Open it again any time.",
      href: "/welcome?again=1",
      dedupeKey: WELCOME_KEY,
      readAt: new Date(),
    },
  });
}
