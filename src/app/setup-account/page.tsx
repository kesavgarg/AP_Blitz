import Link from "next/link";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { AuthShell } from "@/components/auth/auth-shell";
import { SetupForm } from "@/components/auth/setup-form";

export const metadata = { title: "Set up your account", robots: { index: false }, referrer: "no-referrer" as const };

export default async function SetupPage({ searchParams }: { searchParams: Promise<{ token?: string }> }) {
  const { token } = await searchParams;
  const invite = token
    ? await prisma.inviteToken.findUnique({
        where: { token },
        select: { usedAt: true, expiresAt: true, user: { select: { email: true, firstName: true } } },
      })
    : null;
  // Tapping the email button again after setting up goes to log in.
  if (invite?.usedAt) redirect("/login?used=1");

  if (!invite || invite.expiresAt < new Date()) {
    return (
      <AuthShell
        title={invite ? "This link expired." : "This link isn't complete."}
        intro={
          invite
            ? "Your account is still there. Log in with the temporary password from the same email, or reset it."
            : "Open the button in your acceptance email again, or copy the whole link into Safari or Chrome."
        }
      >
        <div className="flex flex-wrap gap-3">
          <Link href="/login" className="velour !px-6 !py-3.5">
            Log in
          </Link>
          <Link href="/forgot-password" className="glass rounded-full px-6 py-3.5 font-semibold">
            Reset my password
          </Link>
        </div>
      </AuthShell>
    );
  }

  return (
    <AuthShell title={`You're in, ${invite.user.firstName}.`} intro={`Choose a password for ${invite.user.email}.`}>
      <SetupForm token={token!} />
    </AuthShell>
  );
}
