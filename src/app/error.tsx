"use client";

import Link from "next/link";

export default function Error({ reset }: { reset: () => void }) {
  return (
    <div className="grid min-h-screen place-items-center px-4 text-center">
      <div className="glass max-w-xl rounded-[2.2rem] p-9 md:p-12">
        <h1 className="font-display text-5xl leading-none">That didn&apos;t load.</h1>
        <p className="mt-4 text-lg text-paper/70">Try again. If it keeps happening, text Kesav what you were doing.</p>
        <div className="mt-8 flex flex-wrap justify-center gap-3">
          <button type="button" onClick={reset} className="velour !px-7 !py-4 !text-base">
            Try again
          </button>
          <Link href="/" className="rounded-full border border-white/20 px-6 py-3.5 font-semibold">
            Go to AP Blitz
          </Link>
        </div>
      </div>
    </div>
  );
}
