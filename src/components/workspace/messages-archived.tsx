import Link from "next/link";

export function MessagesArchived() {
  return (
    <div className="glass mx-auto max-w-2xl rounded-[2.2rem] p-8 md:p-10">
      <h1 className="font-display text-4xl leading-[1.02] text-ink">We talk in the Messages group chat now.</h1>
      <p className="mt-3 text-lg text-ink/70">Old conversations are archived. For anything new, use the AP Blitz group chat in Messages on your phone, or text Kesav.</p>
      <Link href="/workspace" className="velour mt-6 !px-6 !py-3.5">
        Back to the workspace
      </Link>
    </div>
  );
}
