"use server";

import { redirect } from "next/navigation";
import { requireAdmin } from "@/lib/auth";
import { notify } from "@/lib/activity";
import { todayKey } from "@/lib/exam-dates";
import { prisma } from "@/lib/prisma";
import { fullTitle } from "@/lib/script-order";

/** Nudges the person recording a script. One reminder per script per day, no matter who presses it. */
export async function remindMaker(formData: FormData) {
  await requireAdmin();
  const video = await prisma.video.findUnique({
    where: { id: String(formData.get("id") || "") },
    include: { contentItem: { include: { script: { select: { title: true, apUnit: true, status: true } } } } },
  });
  const script = video?.contentItem.script;
  if (!video?.creatorId || video.creatorStatus === "done" || script?.status !== "ASSIGNED") redirect("/admin?reminder=gone");
  const sent = await notify({
    userId: video.creatorId,
    title: `Reminder: ${fullTitle(script)}`,
    body: "You accepted this script. If it's filmed, clear it from Accepted. If you can't do it, put it back so someone else can.",
    href: "/workspace/accepted",
    dedupeKey: `remind:${video.id}:${todayKey()}`,
  });
  redirect(`/admin?reminder=${sent ? "sent" : "already"}`);
}
