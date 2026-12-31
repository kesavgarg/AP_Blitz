"use server";

import { revalidatePath } from "next/cache";
import { requireFounder } from "@/lib/auth";
import { notify } from "@/lib/activity";
import { prisma } from "@/lib/prisma";
import { addWarning, MAX_WARNINGS } from "@/lib/warning-list";
import { changeWarnings } from "@/lib/warnings";

function refresh() {
  revalidatePath("/admin/warnings");
  revalidatePath("/admin/team");
  revalidatePath("/workspace", "layout");
}

async function teammate(formData: FormData) {
  return prisma.user.findFirst({
    where: { id: String(formData.get("userId") || ""), isActive: true, role: { in: ["MEMBER", "TEAM_ADMIN"] } },
    select: { id: true, firstName: true, lastName: true },
  });
}

/** Checks the next circle and alerts them. Only Kesav can. */
export async function giveWarning(formData: FormData) {
  const founder = await requireFounder();
  const person = await teammate(formData);
  if (!person) return;
  const note = String(formData.get("note") || "").trim().slice(0, 200);
  const seen = Number(formData.get("seen"));
  const list = await changeWarnings(person.id, founder, (now) => {
    const next = addWarning(now, seen, { at: new Date().toISOString(), note });
    return next && {
      list: next,
      action: `${founder.firstName} gave ${person.firstName} ${person.lastName} a warning (${next.length} of ${MAX_WARNINGS})`,
    };
  });
  if (list) {
    const reason = note ? (/[.!?]$/.test(note) ? note : `${note}.`) : "You didn't do your video.";
    await notify({
      userId: person.id,
      title: "You got a warning",
      body: `${reason} You have ${list.length} of ${MAX_WARNINGS} warnings.`,
      href: "/workspace",
    });
  }
  refresh();
}

/** Unchecks a circle. No alert, it just comes off their dashboard. */
export async function removeWarning(formData: FormData) {
  const founder = await requireFounder();
  const person = await teammate(formData);
  if (!person) return;
  const at = String(formData.get("at") || "");
  await changeWarnings(person.id, founder, (now) => {
    const next = now.filter((row) => row.at !== at);
    return next.length === now.length
      ? null
      : { list: next, action: `${founder.firstName} took back a warning from ${person.firstName} ${person.lastName}` };
  });
  refresh();
}
