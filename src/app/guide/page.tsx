import Link from "next/link";
import { requireTeam } from "@/lib/auth";
import { homeFor } from "@/lib/account-home";
import { getTeamLinks } from "@/lib/team-links";
import { Playbook } from "@/components/workspace/playbook";

export const metadata = { title: "How to record" };

/** Sits outside the workspace so it opens during the welcome slideshow and for one-video members. */
export default async function GuidePage() {
  const user = await requireTeam();
  const links = await getTeamLinks();
  return (
    <div id="workspace-root" className="ws-dark min-h-screen text-paper">
      <main className="mx-auto max-w-4xl px-4 py-12 md:py-20">
        <h1 className="font-display text-5xl leading-[1.02] md:text-7xl">How we record</h1>
        <p className="mt-4 mb-8 max-w-xl text-lg text-paper/70">Five things that make an AP Blitz video work.</p>
        <Playbook docUrl={links.recordingDoc} hasPdf={Boolean(links.guidePdf)} />
        <Link href={homeFor(user.role)} className="mt-10 inline-block underline decoration-volt decoration-2 underline-offset-4">
          Go to the workspace
        </Link>
      </main>
    </div>
  );
}
