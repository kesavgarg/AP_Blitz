import Link from "next/link";
import { redirect } from "next/navigation";
import { isAdmin, requireTeam } from "@/lib/auth";
import { isOneTimeMember } from "@/lib/one-time";
import { WarningCard } from "@/components/workspace/warning-card";

export const dynamic = "force-dynamic";

export const metadata = { title: "About" };

export default async function AboutBlitzPage() {
  const user = await requireTeam();
  const oneTime = await isOneTimeMember(user.id, user.role);
  if (!oneTime && !isAdmin(user)) redirect("/workspace");

  return (
    <div className="mx-auto max-w-2xl">
    {oneTime ? <WarningCard userId={user.id} className="mb-5" /> : null}
    <div className="rounded-3xl border border-white/15 bg-[#17171b] p-6 text-[#f5f5f3]">
      <p className="text-xs font-semibold text-volt">You&apos;re in</p>
      <h1 className="mt-2 font-display text-4xl">What AP Blitz is</h1>
      <div className="mt-5 space-y-3 text-sm text-white/80">
        <p>AP Blitz is student-run AP content. Students make the videos and the graphics, for other students who are studying.</p>
        <p>You are here to make one video. It will be posted. You pick which one on the next pages, record it, and send it to Kesav.</p>
        <p>This is not a weekly job yet. After the video is in, you can log out and wait, or ask to join the team.</p>
      </div>
      <Link href="/workspace/one-video" className="mt-6 inline-flex rounded-full bg-volt px-5 py-3 text-sm font-semibold text-ink">
        Next: the video you are making
      </Link>
    </div>
    </div>
  );
}
