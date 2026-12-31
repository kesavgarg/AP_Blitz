import "server-only";
import { cache } from "react";
import { prisma } from "@/lib/prisma";

/**
 * Links Kesav sets in Admin > Settings for the team. They're kept as ActivityLog rows
 * (newest wins) because the live database schema has no columns for them.
 */
const KEYS = { recordingDoc: "recording-doc-url", guidePdf: "guide-pdf-file-id" } as const;
const TYPE = "TeamLink";

export type TeamLinkKey = keyof typeof KEYS;

export const getTeamLinks = cache(async () => {
  const read = async (key: TeamLinkKey) => {
    const row = await prisma.activityLog.findFirst({
      where: { objectType: TYPE, objectId: KEYS[key] },
      orderBy: { createdAt: "desc" },
      select: { metadata: true },
    });
    const meta = row?.metadata;
    return meta && typeof meta === "object" && !Array.isArray(meta) && typeof meta.value === "string" ? meta.value : "";
  };
  const [recordingDoc, guidePdf] = await Promise.all([read("recordingDoc"), read("guidePdf")]);
  return { recordingDoc, guidePdf };
});

export async function setTeamLink(key: TeamLinkKey, value: string, user: { id: string; firstName: string }) {
  await prisma.activityLog.create({
    data: {
      userId: user.id,
      action:
        key === "recordingDoc"
          ? `${user.firstName} ${value ? "changed" : "removed"} the recording doc link`
          : `${user.firstName} uploaded a new member guide PDF`,
      objectType: TYPE,
      objectId: KEYS[key],
      metadata: { value },
    },
  });
}
