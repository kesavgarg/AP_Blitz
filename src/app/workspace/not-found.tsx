import Link from "next/link";

export default function WorkspaceNotFound() {
  return (
    <div className="glass mx-auto max-w-xl rounded-[2.2rem] p-8">
      <h1 className="font-display text-4xl leading-[1.02]">This page isn&apos;t on your account.</h1>
      <p className="mt-3 text-lg opacity-70">It belongs to a different role. Ask Kesav if you should have it.</p>
      <Link href="/workspace" className="velour mt-6 !px-6 !py-3.5">
        Back to the workspace
      </Link>
    </div>
  );
}
