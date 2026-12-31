import Link from "next/link";

export default function NotFound() {
  return (
    <div className="grid min-h-screen place-items-center px-4 text-center">
      <div className="glass max-w-xl rounded-[2.2rem] p-9 md:p-12">
        <h1 className="font-display text-5xl leading-none">There&apos;s nothing here.</h1>
        <p className="mt-4 text-lg text-paper/70">The link may be old, or the page may need a different account.</p>
        <Link href="/" className="velour mt-8 !px-7 !py-4 !text-base">
          Go to AP Blitz
        </Link>
      </div>
    </div>
  );
}
