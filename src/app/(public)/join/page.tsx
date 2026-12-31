import Link from "next/link";
import { APPLY_LANES } from "@/lib/roles";
import { SilkBackdrop } from "@/components/fx/silk-backdrop";

export const metadata = { title: "Join the team" };

export default function JoinPage() {
  return (
    <div data-silk-zone className="relative -mt-24 pt-24">
      <SilkBackdrop className="!bottom-auto h-[44rem]" strength={0.38} />
      <div className="relative mx-auto max-w-6xl px-4 pb-24 pt-10 lg:pt-20">
        <h1 className="max-w-4xl font-display text-[2.35rem] leading-[1.02] md:text-6xl">Help other students get their 5.</h1>
        <p className="mt-6 max-w-xl text-lg text-paper/75">
          Start with a single video, or join for every week. Pick one and the application adjusts to it.
        </p>
        <div data-stagger className="mt-12 space-y-3">
          {APPLY_LANES.map((lane) => (
            <Link
              key={lane.id}
              href={`/apply?lane=${lane.id}`}
              className="glass group grid items-center gap-x-8 gap-y-2 rounded-[2rem] p-6 transition hover:ring-2 hover:ring-volt md:grid-cols-[1fr_1.3fr_auto] md:p-8"
            >
              <h2 className="font-display text-3xl md:text-4xl">{lane.name}</h2>
              <p className="text-lg text-paper/75">{lane.description}</p>
              <span className="velour mt-3 justify-self-start md:mt-0">Apply</span>
            </Link>
          ))}
        </div>
        <p className="mt-10 text-paper/65">
          Only want to study?{" "}
          <Link href="/register" className="font-semibold text-paper underline decoration-volt decoration-2 underline-offset-4">
            Make a free student account
          </Link>
        </p>
      </div>
    </div>
  );
}
