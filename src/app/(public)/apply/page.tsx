import { ApplyForm } from "@/components/public/apply-form";
import { SilkBackdrop } from "@/components/fx/silk-backdrop";
import { getApplyLane, type ApplyLaneId } from "@/lib/roles";
import { getOrgSettings } from "@/lib/settings";

export const metadata = { title: "Apply" };

export default async function ApplyPage({ searchParams }: { searchParams: Promise<{ lane?: string }> }) {
  const [{ lane }, settings] = await Promise.all([searchParams, getOrgSettings()]);
  const match = getApplyLane(lane);
  const phone = settings.contactPhone;

  return (
    <div data-silk-zone className="relative -mt-24 pt-24">
      <SilkBackdrop className="!bottom-auto h-[46rem]" strength={0.38} />
      <div className="relative mx-auto grid max-w-6xl gap-10 px-4 pb-24 pt-10 lg:grid-cols-[0.8fr_1.2fr] lg:gap-14 lg:pt-20">
        <header className="self-start lg:sticky lg:top-28">
          <h1 className="font-display text-[2.35rem] leading-[1.02] md:text-6xl">Make AP videos people actually watch.</h1>
          <p className="mt-6 max-w-md text-lg text-paper/75">
            It takes about five minutes. Kesav reads every application, and the answer comes to your email.
          </p>
          <p className="mt-6 text-paper/65">
            Questions? Text{" "}
            <a href={`sms:${phone.replace(/[^\d+]/g, "")}`} className="font-semibold text-volt">
              {phone}
            </a>
          </p>
        </header>
        <ApplyForm defaultLane={match?.id as ApplyLaneId | undefined} />
      </div>
    </div>
  );
}
