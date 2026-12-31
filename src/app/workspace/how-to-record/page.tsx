import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { isFounder, requireTeam } from "@/lib/auth";
import { isEducationalVideoTaker } from "@/lib/one-time";
import { getOrgSettings } from "@/lib/settings";
import { getTeamLinks } from "@/lib/team-links";
import { dismissGuide } from "@/actions/guides";
import { GuideVideo } from "@/components/workspace/guide-video";
import { Playbook } from "@/components/workspace/playbook";
import { SubmitButton } from "@/components/ui/submit-button";

export const dynamic = "force-dynamic";

export const metadata = { title: "How to record" };

export default async function HowToRecordPage() {
  const user = await requireTeam();
  const taker = await isEducationalVideoTaker(user.id, user.role, user.teams);
  if (!taker && !isFounder(user)) notFound();
  const [settings, links, profile] = await Promise.all([
    getOrgSettings(),
    getTeamLinks(),
    prisma.user.findUnique({ where: { id: user.id }, select: { educationalGuideSeenAt: true } }),
  ]);

  return (
    <div className="mx-auto max-w-4xl text-ink">
      <h1 className="font-display text-[2.05rem] leading-[1.05] md:text-5xl">How to record</h1>
      <p className="mt-3 mb-7 max-w-xl text-lg text-ink/70">
        {settings.howToRecordFileId
          ? "Watch the walkthrough, then keep these five in mind."
          : "Five things that make an AP Blitz video work."}
      </p>
      {settings.howToRecordFileId ? (
        <div className="mb-8">
          <GuideVideo fileId={settings.howToRecordFileId} />
        </div>
      ) : null}
      <Playbook docUrl={links.recordingDoc} hasPdf={Boolean(links.guidePdf)} />
      {taker && !profile?.educationalGuideSeenAt ? (
        <form action={dismissGuide} className="mt-7">
          <input type="hidden" name="which" value="educational" />
          <SubmitButton className="velour !px-6 !py-3.5">Got it, take me back</SubmitButton>
        </form>
      ) : null}
    </div>
  );
}
