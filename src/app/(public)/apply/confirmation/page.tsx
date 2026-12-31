import Link from "next/link";
import SentFluid from "@/components/fx/sent-fluid";

export const metadata = { title: "Application received" };

export default async function ConfirmationPage({ searchParams }: { searchParams: Promise<{ id?: string }> }) {
  const { id } = await searchParams;
  return (
    <div className="mx-auto max-w-5xl px-4 pb-24 pt-8">
      <div className="overflow-hidden rounded-[2.2rem] bg-black/40">
        <SentFluid />
      </div>
      <div className="mt-8 flex flex-wrap items-end justify-between gap-6">
        <div className="max-w-xl">
          <h1 className="font-display text-5xl leading-none md:text-6xl">We got it.</h1>
          <p className="mt-4 text-lg text-paper/75">
            Kesav will read your application{id ? <> (<strong className="text-paper">{id}</strong>)</> : null} and email you
            either way. Check your spam folder too.
          </p>
        </div>
        <Link href="/videos" className="velour !px-7 !py-4 !text-base">
          Watch some videos
        </Link>
      </div>
    </div>
  );
}
