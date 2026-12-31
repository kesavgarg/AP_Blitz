import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { isAdmin, requireUser } from "@/lib/auth";
import { isEducationalVideoTaker, isOneTimeMember, isPromotionalMember, oneTimePathAllowed } from "@/lib/one-time";
import { needsWelcome } from "@/lib/onboarding";
import { prisma } from "@/lib/prisma";
import { WorkspaceNav, type NavItem } from "@/components/workspace/nav";
import { Icon } from "@/components/ui/icon";
import { ThemeToggle } from "@/components/workspace/theme-toggle";
import { OneTimeGate } from "@/components/workspace/one-time-gate";
import { ViewAsBanner } from "@/components/view-as-banner";
import Image from "next/image";
import Link from "next/link";

export const dynamic = "force-dynamic";

export default async function WorkspaceLayout({ children }: { children: React.ReactNode }) {
  const user = await requireUser();
  if (user.role === "BLITZER") redirect("/student/dashboard");
  if (await needsWelcome(user)) redirect("/welcome");
  const [oneTime, promotional, educational, unread] = await Promise.all([
    isOneTimeMember(user.id, user.role),
    isPromotionalMember(user.id, user.role),
    isEducationalVideoTaker(user.id, user.role, user.teams),
    prisma.notification.count({ where: { userId: user.id, readAt: null } }),
  ]);
  // Only on a full page load. This layout is kept between in-app moves, so a redirect from here
  // to another workspace page would replay forever. OneTimeGate covers in-app moves.
  const requestHeaders = await headers();
  const pathname = requestHeaders.get("x-pathname") || "";
  const fullLoad = requestHeaders.get("sec-fetch-dest") === "document";
  if (fullLoad && oneTime && pathname.startsWith("/workspace") && !oneTimePathAllowed(pathname)) {
    redirect("/workspace/about");
  }

  const items: NavItem[] = [];
  const founder = user.role === "FOUNDER";
  const has = (key: string) => user.teams.some((team) => team.key === key);
  const scriptWriter = !oneTime && !founder && has("SCRIPT_WRITER");
  let mobile: string[];
  if (oneTime) {
    items.push(
      { href: "/workspace/about", label: "What AP Blitz is", icon: "bolt" },
      { href: "/workspace/one-video", label: "Step 1: Start", icon: "one" },
      { href: "/workspace/trends", label: "Step 2: Pick", icon: "trend" },
      { href: "/workspace/send", label: "Step 3: Send", icon: "send" },
      { href: "/workspace/commitment", label: "Step 4: After", icon: "check" },
    );
    mobile = ["/workspace/one-video", "/workspace/trends", "/workspace/send", "/workspace/commitment"];
  } else {
    // Ordered by how often people need it. Messages, Content Pipeline, Completed Work,
    // Daily Logs and Meetings stay off the sidebar for everyone.
    if (isAdmin(user)) items.push({ href: "/admin", label: "Admin", icon: "shield" });
    items.push({ href: "/workspace", label: "Overview", icon: "home" });
    if (founder || scriptWriter) items.push({ href: "/workspace/scripts", label: "Scripts", icon: "pen" });
    if (educational) {
      items.push({
        href: "/workspace/open-scripts",
        label: scriptWriter ? "Pick a script" : "Scripts",
        icon: "scripts",
      });
    }
    if (educational || founder) items.push({ href: "/workspace/accepted", label: "Accepted", icon: "pin" });
    if (educational || founder) items.push({ href: "/workspace/how-to-record", label: "How to record", icon: "camera" });
    if (promotional) items.push({ href: "/workspace/promo-guide", label: "How to record and edit", icon: "film" });
    items.push({ href: "/workspace/trends", label: "Trends", icon: "trend" });
    if (!founder && has("FIVE_FOR_FIVE")) items.push({ href: "/workspace/five", label: "5 For 5", icon: "books" });
    if (!founder && has("GRAPHIC_DESIGN")) items.push({ href: "/workspace/design", label: "Design requests", icon: "star" });
    if (!founder && has("VIDEO_EDITOR")) items.push({ href: "/workspace/edit", label: "Editing", icon: "film" });
    if (!founder && has("SOCIAL_MEDIA")) items.push({ href: "/workspace/social", label: "Ideas", icon: "bolt" });
    if (founder) items.push({ href: "/workspace/videos", label: "Videos", icon: "play" });
    if (!founder) items.push({ href: "/workspace/tasks", label: "My Tasks", icon: "check" });
    items.push({ href: "/workspace/calendar", label: "Calendar", icon: "calendar" });
    if (user.role === "TEAM_ADMIN") items.push({ href: "/admin/applications", label: "Applications", icon: "inbox" });
    if (!founder) {
      items.push({ href: "/workspace/announcements", label: "Announcements", icon: "megaphone" });
      items.push({ href: "/workspace/notifications", label: "Alerts", icon: "bell", badge: unread || undefined });
    }
    items.push({ href: "/workspace/profile", label: "Profile", icon: "user" });
    mobile = founder
      ? ["/admin", "/workspace", "/workspace/scripts", "/workspace/accepted"]
      : educational
        ? ["/workspace", "/workspace/open-scripts", "/workspace/accepted", scriptWriter ? "/workspace/scripts" : "/workspace/notifications"]
        : scriptWriter
          ? ["/workspace", "/workspace/scripts", "/workspace/tasks", "/workspace/notifications"]
          : ["/workspace", "/workspace/tasks", "/workspace/trends", "/workspace/notifications"];
  }
  items.push({ href: "/api/guide-pdf", label: "New member guide", icon: "guide", external: true });

  const roleLabel = oneTime
    ? "One video"
    : promotional && educational
      ? "Educational + promotional"
    : promotional
      ? "Promotional videos"
      : educational
        ? "Educational videos"
    :
    user.role === "FOUNDER"
      ? "Founder"
      : user.role === "TEAM_ADMIN"
        ? "Team admin"
        : user.teams[0]?.name ?? "Member";

  return (
    <div id="workspace-root" className="ws-dark flex min-h-screen overflow-x-clip bg-[#0b0b0d] text-[#f5f5f3]">
      <WorkspaceNav items={items} name={`${user.firstName} ${user.lastName}`} roleLabel={roleLabel} mobile={mobile} />
      <div className="flex min-w-0 flex-1 flex-col pb-28 md:pb-10">
        {user.viewingAs ? <ViewAsBanner name={`${user.firstName} ${user.lastName}`} /> : null}
        <header className="flex h-16 items-center justify-between gap-3 px-4 md:px-10">
          <Link href="/workspace" className="md:hidden" aria-label="Workspace home">
            <Image src="/logo-ap-blitz.png" alt="AP Blitz" width={48} height={48} className="h-12 w-12 rounded-full object-cover" />
          </Link>
          <div className="ml-auto flex items-center gap-2 text-sm">
            <ThemeToggle />
            {oneTime ? null : (
              <Link
                href={founder ? "/admin/alerts" : "/workspace/notifications"}
                className="inline-flex items-center gap-2 rounded-full border border-white/15 px-3.5 py-2"
              >
                <Icon name="bell" />
                {unread ? `${unread} new` : "Alerts"}
              </Link>
            )}
          </div>
        </header>
        <div className="flex-1 px-4 py-4 md:px-10 md:py-6">
          <OneTimeGate active={Boolean(oneTime)}>{children}</OneTimeGate>
        </div>
      </div>
    </div>
  );
}
