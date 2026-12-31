"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { requireFounder, requireTeam } from "@/lib/auth";
import { mimeOf, saveUpload } from "@/lib/files";
import { setTeamLink } from "@/lib/team-links";

export async function dismissGuide(formData: FormData) {
  const user = await requireTeam();
  const which = String(formData.get("which") || "");
  if (which !== "educational" && which !== "promo") return;
  await prisma.user.update({
    where: { id: user.id },
    data: which === "educational" ? { educationalGuideSeenAt: new Date() } : { promoGuideSeenAt: new Date() },
  });
  revalidatePath("/workspace");
  revalidatePath(which === "educational" ? "/workspace/how-to-record" : "/workspace/promo-guide");
  redirect("/workspace");
}

export async function uploadGuideVideo(formData: FormData) {
  const user = await requireFounder();
  const which = String(formData.get("which") || "");
  if (which !== "record" && which !== "promo") return;
  const file = formData.get("video");
  if (!(file instanceof File) || file.size < 1) return;
  const saved = await saveUpload(file, user.id);
  await prisma.orgSettings.update({
    where: { id: "org" },
    data: which === "record" ? { howToRecordFileId: saved.id } : { promoGuideFileId: saved.id },
  });
  revalidatePath("/admin/settings");
  revalidatePath("/workspace/how-to-record");
  revalidatePath("/workspace/promo-guide");
}

function backToLinks(note: string): never {
  revalidatePath("/admin/settings");
  revalidatePath("/workspace/how-to-record");
  redirect(`/admin/settings?note=${encodeURIComponent(note)}#team-links`);
}

/** The recording doc shown in the welcome slideshow and on How to record. Leave it empty to remove it. */
export async function saveRecordingDoc(formData: FormData) {
  const user = await requireFounder();
  const raw = String(formData.get("url") || "").trim();
  if (raw) {
    let url: URL | null = null;
    try {
      url = new URL(/^[a-z]+:\/\//i.test(raw) ? raw : `https://${raw}`);
    } catch {
      url = null;
    }
    if (!url || url.protocol !== "https:" || !url.hostname.includes(".")) {
      backToLinks("That doesn't look like a link. Copy the share link from Google Docs and paste it again.");
    }
    await setTeamLink("recordingDoc", url.toString(), user);
    backToLinks("Recording doc linked. It's in the slideshow and on How to record now.");
  }
  await setTeamLink("recordingDoc", "", user);
  backToLinks("Recording doc link removed.");
}

export async function uploadGuidePdf(formData: FormData) {
  const user = await requireFounder();
  const file = formData.get("pdf");
  if (!(file instanceof File) || file.size < 1) backToLinks("Pick the PDF first.");
  if (mimeOf(file) !== "application/pdf") backToLinks("That file isn't a PDF.");
  if (file.size > 4 * 1024 * 1024) backToLinks("That PDF is over 4 MB. Export a smaller one and try again.");
  let saved: { id: string } | null = null;
  try {
    saved = await saveUpload(file, user.id);
  } catch (err) {
    console.error("[uploadGuidePdf]", err);
  }
  if (!saved) backToLinks("That PDF didn't upload. Try again.");
  await setTeamLink("guidePdf", saved.id, user);
  backToLinks("New member guide uploaded. The team can open it from the sidebar.");
}
