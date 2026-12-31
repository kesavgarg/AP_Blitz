import Link from "next/link";
import { redirect } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { homeFor } from "@/lib/account-home";
import { prisma } from "@/lib/prisma";
import { WorkspaceNav, type NavItem } from "@/components/workspace/nav";
import { SearchButton } from "@/components/public/search-dialog";
import { ViewAsBanner } from "@/components/view-as-banner";

export const dynamic = "force-dynamic";

const ITEMS: NavItem[] = [
  { href: "/student/dashboard", label: "Dashboard", icon: "home" },
  { href: "/videos", label: "Watch Videos", icon: "play" },
  { href: "/student/classes", label: "My AP Classes", icon: "books" },
  { href: "/student/plan", label: "Study plan", icon: "calendar" },
  { href: "/exams", label: "Exam dates", icon: "clock" },
  { href: "/student/saved", label: "Saved Videos", icon: "star" },
  { href: "/student/requests", label: "Requests", icon: "hand" },
  { href: "/student/feedback", label: "Feedback", icon: "chat" },
  { href: "/student/announcements", label: "Announcements", icon: "megaphone" },
  { href: "/student/notifications", label: "Notifications", icon: "bell" },
  { href: "/student/profile", label: "Profile", icon: "user" },
  { href: "/student/apply", label: "Apply to Join", icon: "pen" },
];

export default async function StudentLayout({ children }: { children: React.ReactNode }) {
  const user = await requireUser();
  if (user.role !== "BLITZER") redirect(homeFor(user.role));
  const unread = await prisma.notification.count({ where: { userId: user.id, readAt: null } });
  const items = ITEMS.map((item) =>
    item.href === "/student/notifications" ? { ...item, badge: unread || undefined, label: "Alerts" } : item,
  );
  return (
    <div className="flex min-h-screen flex-col bg-[#0b0b0d] text-paper">
      {user.viewingAs ? <ViewAsBanner name={`${user.firstName} ${user.lastName}`} /> : null}
      <div className="flex min-h-0 flex-1">
      <WorkspaceNav items={items} name={user.firstName} roleLabel="Blitzer" home="/student/dashboard" mobile={["/student/dashboard", "/videos", "/student/plan", "/student/saved"]} />
      <div className="flex min-w-0 flex-1 flex-col pb-28 md:pb-0">
        <header className="flex h-16 items-center justify-between border-b border-white/10 px-4 md:px-8">
          <p className="font-display text-lg">Blitzer</p>
          <div className="flex items-center gap-2">
            <SearchButton />
            <Link href="/videos" className="velour !py-2.5 !text-sm">Watch</Link>
          </div>
        </header>
        <div className="flex-1 px-4 py-6 md:px-8">{children}</div>
      </div>
      </div>
    </div>
  );
}
