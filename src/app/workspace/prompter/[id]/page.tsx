import { notFound } from "next/navigation";
import { canWriteScripts, requireTeam } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { isEducationalVideoTaker } from "@/lib/one-time";
import { fullTitle } from "@/lib/script-order";
import { promptLines } from "@/lib/script-time";
import { Prompter } from "@/components/workspace/prompter";

export const dynamic = "force-dynamic";
export const metadata = { title: "Teleprompter" };

export default async function PrompterPage({ params }: { params: Promise<{ id: string }> }) {
  const user = await requireTeam();
  const { id } = await params;
  const script = await prisma.script.findUnique({
    where: { id },
    select: { title: true, apUnit: true, body: true, status: true, contentItem: { select: { video: { select: { creatorId: true } } } } },
  });
  if (!script) notFound();
  // Same people who can already read it: writers and Kesav, the maker who accepted it, or any maker while it's open.
  const creatorId = script.contentItem.video?.creatorId;
  const writer = canWriteScripts(user);
  const maker = !writer && (creatorId === user.id || (script.status === "APPROVED" && !creatorId && (await isEducationalVideoTaker(user.id, user.role, user.teams))));
  if (!writer && !maker) notFound();

  return (
    <Prompter
      title={fullTitle(script)}
      lines={promptLines(script.body)}
      back={creatorId === user.id ? "/workspace/accepted" : writer ? `/workspace/scripts?id=${id}` : "/workspace/open-scripts"}
    />
  );
}
