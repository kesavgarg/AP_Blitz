import { redirect } from "next/navigation";
import { getSessionUser } from "@/lib/auth";
import { homeFor } from "@/lib/account-home";
import { safeNextPath } from "@/lib/safe-path";
import { AuthShell } from "@/components/auth/auth-shell";
import { LoginForm } from "@/components/auth/login-form";

export const metadata = { title: "Log in" };

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string; email?: string; used?: string }>;
}) {
  const [{ next, email, used }, user] = await Promise.all([searchParams, getSessionUser()]);
  // Already signed in on this device: skip the form.
  if (user) redirect(safeNextPath(next ?? "", user.role) ?? homeFor(user.role));
  return (
    <AuthShell
      title="Log in"
      intro={
        used
          ? "Your account is already set up. Log in with the password you chose."
          : "You only do this once on each device. After that, the site opens straight to your workspace."
      }
    >
      <LoginForm next={next} email={email} />
    </AuthShell>
  );
}
