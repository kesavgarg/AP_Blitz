import { BrandMark } from "@/components/brand";
import { SilkBackdrop } from "@/components/fx/silk-backdrop";

/** The full-screen frame around log in, account setup and password pages. */
export function AuthShell({ title, intro, children }: { title: string; intro?: React.ReactNode; children: React.ReactNode }) {
  return (
    <main data-silk-zone className="relative grid min-h-[100svh] place-items-center overflow-hidden bg-[#070506] px-4 py-12">
      <SilkBackdrop strength={0.42} />
      <div className="glass rise-in relative w-full max-w-md rounded-[2.2rem] p-7 md:p-9">
        <BrandMark size="sm" href="/?view=site" />
        <h1 className="mt-5 font-display text-4xl leading-[1.02] md:text-5xl">{title}</h1>
        {intro ? <p className="mt-3 text-paper/75">{intro}</p> : null}
        <div className="mt-7">{children}</div>
      </div>
    </main>
  );
}
