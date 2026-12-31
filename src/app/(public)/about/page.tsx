import Link from "next/link";
import { getOrgSettings } from "@/lib/settings";
import { ROLES } from "@/lib/roles";
import { SilkBackdrop } from "@/components/fx/silk-backdrop";

export const metadata = { title: "About Us" };

export default async function AboutPage() {
  const settings = await getOrgSettings();
  return (
    <div data-silk-zone className="relative -mt-24 pt-24">
      <SilkBackdrop className="!bottom-auto h-[44rem]" strength={0.38} />
      <div className="relative mx-auto max-w-6xl px-4 pb-24 pt-10 lg:pt-20">
        <h1 className="max-w-4xl font-display text-[2.35rem] leading-[1.02] md:text-6xl">Students making AP content for other students.</h1>
        <p className="mt-6 max-w-2xl text-lg text-paper/75">{settings.founderBio}</p>

        <div className="mt-14 grid gap-10 md:grid-cols-2">
          <section>
            <h2 className="font-display text-3xl">Here to study?</h2>
            <p className="mt-3 text-lg text-paper/70">
              Every video is free. A student account lets you save videos, follow your classes and ask for topics.
            </p>
            <div className="mt-6 flex flex-wrap gap-3">
              <Link href="/videos" className="velour !px-6 !py-3.5">
                Watch videos
              </Link>
              <Link href="/register" className="glass rounded-full px-6 py-3.5 font-semibold">
                Make an account
              </Link>
            </div>
          </section>
          <section>
            <h2 className="font-display text-3xl">Want to make them?</h2>
            <p className="mt-3 text-lg text-paper/70">
              Apply to the team. Kesav reads every application and emails you either way.
            </p>
            <div className="mt-6">
              <Link href="/join" className="velour velour-rose !px-6 !py-3.5">
                Join the team
              </Link>
            </div>
          </section>
        </div>

        <h2 className="scroll-slide mt-24 font-display text-4xl md:text-6xl">Who does what</h2>
        <dl className="mt-6 divide-y divide-white/10">
          {ROLES.map((role) => (
            <div key={role.slug} className="grid gap-x-10 gap-y-1 py-6 md:grid-cols-[1fr_1.6fr]">
              <dt className="font-display text-2xl font-bold">{role.name}</dt>
              <dd className="text-lg text-paper/70">{role.description}</dd>
            </div>
          ))}
        </dl>
      </div>
    </div>
  );
}
