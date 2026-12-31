import { Icon } from "@/components/ui/icon";

const CANVA = "https://canva.link/qrjqhe7j0njqjxm";
const EXAMPLE = "https://youtube.com/shorts/ybdpNFjoHlE";

const STEPS: { title: string; body: React.ReactNode }[] = [
  {
    title: "Post one video a week",
    body: "Miss a week and you get one warning. Being sick or traveling is the only exception, so tell Kesav early.",
  },
  {
    title: "Grab your script",
    body: "Take the first one in your subject and accept it. You can also write your own.",
  },
  {
    title: "Hook them twice",
    body: "Open with something to look at and something to hear. “Did you know…?” works. So does “If you're a high schooler, you need to hear this.”",
  },
  {
    title: "Change the angle with every clip",
    body: "Move the camera each time you cut. Film in good light, with the light in front of you.",
  },
  {
    title: "Make the thumbnail",
    body: (
      <>
        Use the{" "}
        <a href={CANVA} target="_blank" rel="noopener noreferrer" className="font-semibold text-volt underline underline-offset-4">
          Canva template
        </a>{" "}
        so every post matches.
      </>
    ),
  },
];

/** The playbook from the new member guide, plus the full recording doc once Kesav links one. */
export function Playbook({ docUrl, hasPdf }: { docUrl: string; hasPdf: boolean }) {
  return (
    <>
      <div className="flex flex-wrap gap-3">
        {docUrl ? (
          <a href={docUrl} target="_blank" rel="noopener noreferrer" className="velour !px-6 !py-3.5 !text-base">
            Open the recording doc <Icon name="external" />
          </a>
        ) : null}
        {hasPdf ? (
          <a
            href="/api/guide-pdf"
            target="_blank"
            rel="noopener noreferrer"
            className="glass inline-flex items-center gap-2 rounded-full px-6 py-3.5 font-semibold"
          >
            New member guide <Icon name="external" />
          </a>
        ) : null}
        <a
          href={EXAMPLE}
          target="_blank"
          rel="noopener noreferrer"
          className="glass inline-flex items-center gap-2 rounded-full px-6 py-3.5 font-semibold"
        >
          Watch an example <Icon name="play" />
        </a>
      </div>
      <ol className="mt-8 divide-y divide-white/10 rounded-[2rem] bg-white px-6 md:px-8">
        {STEPS.map((step, i) => (
          <li key={step.title} className="grid gap-x-6 gap-y-1 py-6 md:grid-cols-[3rem_1fr]">
            <span className="font-display text-3xl font-extrabold text-volt">{i + 1}</span>
            <div>
              <h2 className="font-display text-2xl leading-tight">{step.title}</h2>
              <p className="mt-2 max-w-xl text-lg leading-relaxed opacity-75">{step.body}</p>
            </div>
          </li>
        ))}
      </ol>
    </>
  );
}
