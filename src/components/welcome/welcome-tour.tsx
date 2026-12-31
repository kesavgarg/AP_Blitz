"use client";

import dynamic from "next/dynamic";
import Image from "next/image";
import { useCallback, useEffect, useRef, useState, useTransition } from "react";
import { finishWelcome } from "@/actions/welcome";
import { SilkBackdrop } from "@/components/fx/silk-backdrop";
import { VelourButton } from "@/components/ui/velour-button";
import { Icon } from "@/components/ui/icon";
import { cn } from "@/lib/utils";

const SentFluid = dynamic(() => import("@/components/fx/sent-fluid"), { ssr: false });

export type TourKind = "scripts" | "one-video" | "promo" | "writer" | "tasks";

/** The button follows the letters, about 3 seconds in. This is the longest anyone waits for it. */
const BUTTON_FALLBACK = 6000;
const FADE_MS = 1100;

const WORK: Record<TourKind, { title: React.ReactNode; body: string }> = {
  scripts: {
    title: (
      <>
        Pick the first script. <span className="text-volt">Accept it.</span>
      </>
    ),
    body: "Open Scripts and choose your subject. The one at the top is always next, so take that one and press Accept before you record. When the video is done, delete it from your list.",
  },
  "one-video": {
    title: (
      <>
        Pick one video. <span className="text-volt">Take it.</span>
      </>
    ),
    body: "Your steps are on the left. Choose one idea from the list and take it, so nobody else films the same one. Then record it and text it to Kesav.",
  },
  promo: {
    title: (
      <>
        Pick a trend. <span className="text-volt">Take it.</span>
      </>
    ),
    body: "Open Trends, choose one you want to make, and take it before you record. Edit it yourself, then text it to Kesav.",
  },
  writer: {
    title: (
      <>
        Write it. <span className="text-volt">Publish it.</span>
      </>
    ),
    body: "Open Scripts and start a new one. Put the unit number on every script, like 5.6, so video makers get them in the right order. You can see who accepted each one.",
  },
  tasks: {
    title: (
      <>
        Check your tasks <span className="text-volt">first.</span>
      </>
    ),
    body: "My Tasks shows what you've been given and when it's due. Start with the one due soonest.",
  },
};

export function WelcomeTour({
  firstName,
  kind,
  phone,
  docHref,
}: {
  firstName: string;
  kind: TourKind;
  phone: string;
  docHref: string;
}) {
  const [step, setStep] = useState(0);
  const [canEnter, setCanEnter] = useState(false);
  const [leaving, setLeaving] = useState(false);
  const [, startTransition] = useTransition();
  const headingRef = useRef<HTMLHeadingElement>(null);
  const last = step === 3;

  const go = useCallback((next: number) => setStep(Math.max(0, Math.min(3, next))), []);

  const enter = useCallback(() => {
    setLeaving(true);
    window.setTimeout(() => startTransition(() => finishWelcome()), FADE_MS);
  }, []);

  useEffect(() => {
    if (!last) return;
    const timer = window.setTimeout(() => setCanEnter(true), BUTTON_FALLBACK);
    return () => window.clearTimeout(timer);
  }, [last]);

  useEffect(() => {
    if (step > 0) headingRef.current?.focus({ preventScroll: true });
  }, [step]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "ArrowRight") go(step + 1);
      if (e.key === "ArrowLeft") go(step - 1);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [go, step]);

  const digits = phone.replace(/[^\d+]/g, "");
  const heading = "font-display text-[2.15rem] leading-[1.04] outline-none md:text-5xl";
  const copy = "mt-5 max-w-md text-lg leading-relaxed text-paper/75";

  return (
    <main data-silk-zone className="relative min-h-[100svh] overflow-hidden bg-[#0b0b0d] text-paper">
      {last ? null : <SilkBackdrop strength={0.5} />}

      {last ? (
        <section className="tour-in relative flex min-h-[100svh] flex-col">
          <h1 ref={headingRef} tabIndex={-1} className="sr-only">
            Welcome, {firstName}
          </h1>
          <SentFluid
            digits="WELCOME"
            background="transparent"
            onLanded={() => setCanEnter(true)}
            style={{ position: "absolute", inset: 0, width: "100%", height: "100%", minHeight: 0, aspectRatio: "auto" }}
          />
          <div
            className={cn(
              "absolute right-4 top-4 transition-[opacity,transform] duration-700 md:right-8 md:top-8",
              canEnter ? "translate-y-0 opacity-100" : "pointer-events-none invisible translate-y-3 opacity-0",
            )}
          >
            {canEnter ? (
              <VelourButton onClick={enter} width={190} height={66}>
                Let&apos;s go
              </VelourButton>
            ) : null}
          </div>
          {/* Seven letters across a phone are small, so the greeting is written out big there too. */}
          <p className="pointer-events-none absolute inset-x-0 top-[17%] px-4 text-center font-display text-2xl text-paper/75 md:top-[13%] md:text-3xl">
            <span aria-hidden="true" className="mb-3 block text-[4.2rem] font-extrabold leading-none text-paper md:hidden">
              Welcome
            </span>
            {firstName}, you&apos;re on the team.
          </p>
        </section>
      ) : (
        <section className="relative mx-auto flex min-h-[100svh] max-w-6xl flex-col gap-5 px-4 py-5 md:px-8 md:py-8">
          <header className="flex items-center justify-between">
            <Image src="/logo-ap-blitz.png" alt="AP Blitz" width={56} height={56} priority className="h-14 w-14 rounded-full object-cover" />
            <ol className="flex items-center gap-2" aria-label="Progress">
              {[0, 1, 2, 3].map((i) => (
                <li key={i}>
                  <button
                    type="button"
                    onClick={() => go(i)}
                    disabled={i > step}
                    aria-label={`Slide ${i + 1} of 4`}
                    aria-current={i === step ? "step" : undefined}
                    className="grid h-8 place-items-center px-0.5"
                  >
                    <span
                      className={cn(
                        "block h-2 rounded-full transition-[width,background-color] duration-300",
                        i === step ? "w-9 bg-volt" : i < step ? "w-2 bg-paper/70" : "w-2 bg-paper/25",
                      )}
                    />
                  </button>
                </li>
              ))}
            </ol>
          </header>

          <div key={step} className="glass liquid tour-in my-auto grid items-center gap-8 rounded-[2.4rem] p-6 md:grid-cols-[1.05fr_0.95fr] md:p-12">
            <div>
              {step === 0 ? (
                <>
                  <h1 ref={headingRef} tabIndex={-1} className={heading}>
                    Hey {firstName}. Stay on the <span className="text-volt">Messages group chat.</span>
                  </h1>
                  <p className={copy}>
                    It&apos;s the AP Blitz group chat in the Messages app on your phone. Everything gets announced there, so
                    read it, react to it, and answer when someone asks you something. Stuck, or not in it yet? Text Kesav.
                  </p>
                  <a href={`sms:${digits}`} className="mt-6 inline-flex items-center gap-2.5 font-display text-xl font-bold text-volt">
                    <Icon name="chat" /> {phone}
                  </a>
                </>
              ) : null}
              {step === 1 ? (
                <>
                  <h1 ref={headingRef} tabIndex={-1} className={heading}>
                    {WORK[kind].title}
                  </h1>
                  <p className={copy}>{WORK[kind].body}</p>
                </>
              ) : null}
              {step === 2 ? (
                <>
                  <h1 ref={headingRef} tabIndex={-1} className={heading}>
                    Read this <span className="text-volt">before you record.</span>
                  </h1>
                  <p className={copy}>
                    It covers hooks, lighting, angles and thumbnails, and it takes a few minutes. You can open it again
                    from the workspace whenever you need it.
                  </p>
                  <a href={docHref} target="_blank" rel="noopener noreferrer" className="velour mt-7 !px-6 !py-3.5 !text-base">
                    Open the recording doc <Icon name="external" />
                  </a>
                </>
              ) : null}
            </div>
            <div aria-hidden="true" className="relative mx-auto w-full max-w-sm">
              {step === 0 ? <ChatArt /> : step === 1 ? <StackArt kind={kind} /> : <DocArt />}
            </div>
          </div>

          <footer className="flex items-center justify-between gap-4">
            <button
              type="button"
              onClick={() => go(step - 1)}
              className={cn("rounded-full px-5 py-3 font-semibold text-paper/75", step === 0 && "invisible")}
            >
              Back
            </button>
            <VelourButton onClick={() => go(step + 1)} width={164} height={60}>
              Next
            </VelourButton>
          </footer>
        </section>
      )}

      <div
        className={cn(
          "pointer-events-none fixed inset-0 z-50 bg-black transition-opacity ease-in",
          leaving ? "opacity-100" : "opacity-0",
        )}
        style={{ transitionDuration: `${FADE_MS}ms` }}
      />
    </main>
  );
}

function ChatArt() {
  const bubble = "tour-pop w-fit max-w-[85%] rounded-[1.4rem] px-4 py-3";
  return (
    <div className="space-y-3 py-4">
      <p className="tour-pop pb-1 text-center text-sm text-paper/70">
        <span className="block font-semibold text-paper">AP Blitz</span>
        Messages group chat
      </p>
      <p className={cn(bubble, "glass rounded-bl-md")} style={{ animationDelay: "250ms" }}>
        New AP World scripts are up
      </p>
      <p className={cn(bubble, "glass rounded-bl-md")} style={{ animationDelay: "700ms" }}>
        Who has 5.6?
      </p>
      <p
        className={cn(bubble, "ml-auto rounded-br-md bg-volt font-medium text-[#170a03]")}
        style={{ animationDelay: "1300ms" }}
      >
        Me, just accepted it
      </p>
      <p className={cn(bubble, "glass rounded-bl-md")} style={{ animationDelay: "1800ms" }}>
        🔥🔥
      </p>
    </div>
  );
}

function StackArt({ kind }: { kind: TourKind }) {
  const numbered = kind === "scripts" || kind === "writer";
  const rows = numbered ? ["5.6", "6.1", "6.6"] : ["1", "2", "3"];
  const label = kind === "tasks" ? "Start" : kind === "writer" ? "Publish" : kind === "scripts" ? "Accept" : "Take it";
  return (
    <div className="space-y-3 py-2">
      {rows.map((row, i) => (
        <div
          key={row}
          className={cn(
            "tour-pop glass flex items-center gap-4 rounded-[1.6rem] p-4",
            i === 0 && "!bg-volt/20 ring-2 ring-volt",
          )}
          style={{ animationDelay: `${200 + i * 160}ms`, ["--rest" as string]: i === 0 ? 1 : 0.62 - i * 0.16 }}
        >
          <span className="w-14 font-display text-2xl font-extrabold">{row}</span>
          <span className="flex-1 space-y-2">
            <span className="block h-2 w-full rounded-full bg-paper/30" />
            <span className="block h-2 w-2/3 rounded-full bg-paper/20" />
          </span>
          {i === 0 ? <span className="velour !px-4 !py-2 !text-sm">{label}</span> : null}
        </div>
      ))}
    </div>
  );
}

function DocArt() {
  return (
    <div className="tour-pop mx-auto w-60 rotate-3 rounded-[1.4rem] bg-paper p-6 text-[#161619] shadow-2xl" style={{ animationDelay: "200ms" }}>
      <p className="font-display text-xl font-extrabold leading-tight">Hook them twice</p>
      <div className="mt-4 space-y-2.5">
        {[100, 92, 96, 60].map((w) => (
          <span key={w} className="block h-2 rounded-full bg-black/12" style={{ width: `${w}%` }} />
        ))}
      </div>
      <div className="mt-5 grid h-24 place-items-center rounded-xl bg-volt">
        <Icon name="play" className="h-9 w-9 text-[#170a03]" />
      </div>
      <div className="mt-5 space-y-2.5">
        {[88, 100, 45].map((w) => (
          <span key={w} className="block h-2 rounded-full bg-black/12" style={{ width: `${w}%` }} />
        ))}
      </div>
    </div>
  );
}
