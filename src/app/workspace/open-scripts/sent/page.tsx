import Link from "next/link";
import { redirect } from "next/navigation";
import { requireTeam } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { shortTitle, unitLabel } from "@/lib/script-order";
import SentFluid from "@/components/fx/sent-fluid";
import { VelourButton } from "@/components/ui/velour-button";

export const metadata = { title: "Script accepted" };

export default async function ScriptSentPage({ searchParams }: { searchParams: Promise<{ id?: string }> }) {
  const user = await requireTeam();
  const { id } = await searchParams;
  const script = id
    ? await prisma.script.findFirst({
        where: { id, contentItem: { video: { creatorId: user.id } } },
        select: { title: true, apUnit: true, apSubject: true },
      })
    : null;
  if (!script) redirect("/workspace/accepted");

  return (
    <div className="mx-auto max-w-4xl">
      <div className="overflow-hidden rounded-[2.2rem] bg-black/40">
        <SentFluid digits="SENT" />
      </div>
      <div className="mt-7 flex flex-wrap items-center justify-between gap-6">
        <div className="min-w-0 max-w-xl">
          <h1 className="font-display text-4xl leading-[1.03] text-ink md:text-5xl">It&apos;s yours to record.</h1>
          <p className="mt-3 text-lg text-ink/75">
            <strong className="text-ink">
              {unitLabel(script)} {shortTitle(script)}
            </strong>{" "}
            is in your Accepted list. You have one week.
          </p>
          <Link href="/workspace/how-to-record" className="mt-4 inline-block text-ink/70 underline decoration-volt decoration-2 underline-offset-4">
            Read how to record first
          </Link>
        </div>
        <VelourButton href="/workspace/accepted" width={232} height={66}>
          View it in Accepted
        </VelourButton>
      </div>
    </div>
  );
}
