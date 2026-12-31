import Link from "next/link";
import { redirect } from "next/navigation";
import { needsWelcome } from "@/lib/onboarding";
import { getViewingAsLabel, isFounder, requireAdmin } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { AdminNav } from "@/components/admin/admin-nav";
import { getOrgSettings } from "@/lib/settings";
import { AlertWatcher } from "@/components/workspace/alert-watcher";
import { ViewAsBanner } from "@/components/view-as-banner";

export const dynamic = "force-dynamic";

const LINKS = [
  { href: "/admin", label: "Overview" },
  { href: "/admin/alerts", label: "Alerts" },
  { href: "/admin/applications", label: "Applications" },
  { href: "/admin/insights", label: "Insights", founderOnly: true },
  { href: "/admin/team", label: "Team", founderOnly: true },
  { href: "/admin/warnings", label: "Warnings", founderOnly: true },
  { href: "/workspace/scripts", label: "Scripts", founderOnly: true },
  { href: "/admin/feedback", label: "Feedback" },
  { href: "/workspace/announcements", label: "Announcements" },
  { href: "/admin/settings", label: "Settings", founderOnly: true },
];

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const user = await requireAdmin();
  if (await needsWelcome(user)) redirect("/welcome");
  const [settings, viewing, unread] = await Promise.all([
    getOrgSettings(),
    getViewingAsLabel(),
    prisma.notification.count({ where: { userId: user.id, readAt: null } }),
  ]);
  const emailReady = Boolean(settings.smtpHost && settings.smtpUser && settings.smtpPass);
  const links = LINKS.filter((link) => !link.founderOnly || isFounder(user)).map((link) => ({
    href: link.href,
    label: link.label,
    badge: link.href === "/admin/alerts" ? unread : 0,
  }));
  return (
    <div className="mesh min-h-screen text-paper" data-stars="faint">
      <AlertWatcher baseTitle="Admin · AP Blitz" />
      {viewing ? <ViewAsBanner name={viewing.name} /> : null}
      <AdminNav links={links} />
      {!emailReady ? (
        <div className="border-b border-coral/30 bg-coral/15 px-4 py-3 text-sm">
          <div className="mx-auto max-w-6xl">
            Emails aren&apos;t set up, so nobody gets their login link. Add a Gmail app password in{" "}
            <Link href="/admin/settings" className="font-semibold text-volt underline">
              Settings
            </Link>
            .
          </div>
        </div>
      ) : null}
      <div className="mx-auto max-w-6xl px-4 pb-24 pt-8 md:pt-12">{children}</div>
    </div>
  );
}
