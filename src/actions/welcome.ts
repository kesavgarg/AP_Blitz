"use server";

import { redirect } from "next/navigation";
import { requireRealUser } from "@/lib/auth";
import { homeFor } from "@/lib/account-home";
import { markWelcomeSeen } from "@/lib/onboarding";

export async function finishWelcome() {
  const user = await requireRealUser();
  if (user.role !== "BLITZER") await markWelcomeSeen(user.id);
  redirect(homeFor(user.role));
}
