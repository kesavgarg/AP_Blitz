"use server";

import { headers } from "next/headers";
import { after } from "next/server";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { applicationSchema, oneVideoApplicationSchema } from "@/lib/validations";
import { clientIp, rateLimit } from "@/lib/rate-limit";
import { revalidatePath } from "next/cache";
import { logActivity, nextApplicationId, notify } from "@/lib/activity";
import { sendAdminApplicationNotice, sendApplicationReceived } from "@/lib/email";
import { getOrgSettings } from "@/lib/settings";
import { getApplyLane } from "@/lib/roles";
import { saveUpload } from "@/lib/files";

export type ApplyState = {
  error?: string;
  fieldErrors?: Record<string, string[]>;
} | undefined;

export async function submitApplication(
  _prev: ApplyState,
  formData: FormData,
): Promise<ApplyState> {
  const ip = clientIp(await headers());
  const emailKey = String(formData.get("email") || "").trim().toLowerCase();
  const [byIp, byAccount] = await Promise.all([
    rateLimit(`apply:ip:${ip}`, 20, 30 * 60 * 1000),
    rateLimit(`apply:acct:${emailKey || ip}`, 5, 30 * 60 * 1000),
  ]);
  if (!byIp.ok || !byAccount.ok) return { error: "Too many applications from this network. Try later." };

  const oneVideo = formData.get("lane") === "one-video";
  const optionalYes = (name: string) => formData.get(name) || (oneVideo ? undefined : null);
  const parsed = (oneVideo ? oneVideoApplicationSchema : applicationSchema).safeParse({
    firstName: formData.get("firstName"),
    lastName: formData.get("lastName"),
    gradeLevel: formData.get("gradeLevel"),
    highSchool: formData.get("highSchool"),
    cityCounty: formData.get("cityCounty") ?? (oneVideo ? "" : null),
    email: formData.get("email"),
    phone: formData.get("phone"),
    // Optional. The form joins the tapped classes itself; this covers a submit from before the page finished loading.
    apClasses:
      formData.get("apClasses") ??
      [...formData.getAll("apPick"), formData.get("apOther")].map((v) => String(v ?? "").trim()).filter(Boolean).join(", "),
    lane: formData.get("lane"),
    videoLane: formData.get("videoLane") || "",
    experience: formData.get("experience") || "",
    keepSiteOpen: optionalYes("keepSiteOpen"),
    canBeRemoved: optionalYes("canBeRemoved"),
    weeklyDeadline: optionalYes("weeklyDeadline"),
    deadlineScenario: formData.get("deadlineScenario") ?? (oneVideo ? "" : null),
    additionalInfo: formData.get("additionalInfo") || "",
  });

  if (!parsed.success) {
    return {
      error: "Please fix the highlighted fields.",
      fieldErrors: parsed.error.flatten().fieldErrors as Record<string, string[]>,
    };
  }

  const data = parsed.data;
  const lane = getApplyLane(data.lane);
  if (!lane) return { error: "Pick a role." };
  if (!oneVideo && (data.keepSiteOpen !== "YES" || data.canBeRemoved !== "YES" || data.weeklyDeadline !== "YES")) {
    return { error: "You have to agree to all three of those to apply." };
  }
  if (lane.choosesVideos && data.videoLane !== "EDUCATIONAL" && data.videoLane !== "PROMOTIONAL") {
    return { error: "Video takers need to choose educational videos or promotional videos." };
  }
  const photo = formData.get("photo");
  if (!(photo instanceof File) || photo.size < 1) {
    return { error: "Upload a photo of yourself. That part is required." };
  }
  const founder = await prisma.user.findFirst({
    where: { role: "FOUNDER", isActive: true },
    select: { id: true },
  });
  if (!founder) return { error: "Applications are not open yet." };
  let photoUrl = "";
  try {
    const saved = await saveUpload(photo, founder.id);
    photoUrl = `/api/files/${saved.id}`;
  } catch (err) {
    return { error: err instanceof Error ? err.message : "That photo could not be saved. Use a JPG or PNG." };
  }

  let applicationId = "";
  let created: { id: string } | null = null;
  let lastErr: unknown = null;
  // Two people applying at once can pick the same ID; try the next one.
  for (let attempt = 0; attempt < 5 && !created; attempt++) {
    applicationId = await nextApplicationId(attempt);
    try {
      created = await prisma.application.create({
        data: {
          applicationId,
          firstName: data.firstName,
          lastName: data.lastName,
          gradeLevel: data.gradeLevel,
          highSchool: data.highSchool,
          cityCounty: data.cityCounty ?? "",
          email: data.email.toLowerCase(),
          phone: data.phone,
          apClasses: data.apClasses ?? "",
          firstChoice: lane.team,
          secondChoice: lane.team,
          experience: data.experience || null,
          expectContribute: data.keepSiteOpen ?? "YES",
          expectRespond: "YES",
          expectRemoval: data.canBeRemoved ?? "YES",
          expectConduct: "YES",
          expectDeadlines: data.weeklyDeadline ?? "YES",
          deadlineScenario: data.deadlineScenario ?? "",
          additionalInfo: data.additionalInfo || null,
          photoUrl,
          commitment: lane.commitment,
          videoLane: lane.choosesVideos ? String(data.videoLane) : "",
        },
        select: { id: true },
      });
    } catch (err) {
      lastErr = err;
      const dup = typeof err === "object" && err !== null && (err as { code?: string }).code === "P2002";
      if (!dup) break;
    }
  }
  if (!created) {
    console.error("[apply:create]", lastErr);
    return { error: "The application did not save. Please submit again in a minute." };
  }

  try {
    await logActivity({
      action: `${data.firstName} ${data.lastName} submitted application ${applicationId}`,
      objectType: "Application",
      objectId: applicationId,
    });
  } catch (err) {
    console.error("[apply:log]", err);
  }

  const createdId = created.id;
  const applicantName = `${data.firstName} ${data.lastName}`;
  const applicantEmail = data.email;
  const applicantFirst = data.firstName;
  const noticeBody = lane.commitment === "ONE_TIME"
    ? `${applicantName} sent a photo and wants to film one video (${applicationId}). Accept or decline them.`
    : `${applicantName} applied for ${lane.name} (${applicationId}). Open Applications to accept or decline.`;

  after(async () => {
    try {
      const settings = await getOrgSettings();
      const received = await sendApplicationReceived(applicantEmail, applicantFirst, applicationId);
      await sendAdminApplicationNotice(
        settings.contactEmail || "kesavgarg@gmail.com",
        applicantName,
        applicationId,
      );
      await prisma.application.update({
        where: { id: createdId },
        data: { lastEmailStatus: received.sent ? "sent" : received.error || "failed" },
      });
    } catch (err) {
      console.error("[apply:email]", err);
    }

    try {
      const reviewer = await prisma.user.findFirst({
        where: { role: "FOUNDER", isActive: true },
        select: { id: true },
      });
      if (reviewer) {
        await notify({
          userId: reviewer.id,
          title: "New application",
          body: noticeBody,
          href: `/admin/applications/${createdId}`,
        });
      }
    } catch (err) {
      console.error("[apply:notify]", err);
    }
  });

  revalidatePath("/admin");
  revalidatePath("/admin/applications");
  revalidatePath(`/admin/applications/${createdId}`);
  redirect(`/apply/confirmation?id=${encodeURIComponent(applicationId)}`);
}
