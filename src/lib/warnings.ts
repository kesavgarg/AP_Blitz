import "server-only";
import type { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { readWarnings, type Warning } from "@/lib/warning-list";

/**
 * A member's warnings. Each change saves the whole list as an ActivityLog row and the newest
 * row wins, because the live database schema has no table for them.
 */
const TYPE = "Warnings";

export async function getWarnings(userIds: string[]) {
  const rows = await prisma.activityLog.findMany({
    where: { objectType: TYPE, objectId: { in: userIds } },
    orderBy: { createdAt: "desc" },
    distinct: ["objectId"],
    select: { objectId: true, metadata: true },
  });
  return new Map(rows.map((row) => [row.objectId!, readWarnings(row.metadata)]));
}

/** Changes one person's list. `change` returns null to leave it alone. */
export async function changeWarnings(
  userId: string,
  by: { id: string },
  change: (list: Warning[]) => { list: Warning[]; action: string } | null,
) {
  return prisma.$transaction(async (tx) => {
    // One change at a time per person, so a double press can't send two warnings.
    await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${`${TYPE}:${userId}`}))`;
    const row = await tx.activityLog.findFirst({
      where: { objectType: TYPE, objectId: userId },
      orderBy: { createdAt: "desc" },
      select: { metadata: true },
    });
    const next = change(readWarnings(row?.metadata));
    if (!next) return null;
    await tx.activityLog.create({
      data: {
        userId: by.id,
        action: next.action,
        objectType: TYPE,
        objectId: userId,
        metadata: { warnings: next.list } satisfies Prisma.InputJsonValue,
      },
    });
    return next.list;
  });
}
