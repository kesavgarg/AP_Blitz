import { redirect } from "next/navigation";
import { requireRealUser } from "@/lib/auth";
import { homeFor } from "@/lib/account-home";
import { needsWelcome } from "@/lib/onboarding";
import { isEducationalVideoTaker, isOneTimeMember, isPromotionalMember } from "@/lib/one-time";
import { getOrgSettings } from "@/lib/settings";
import { getTeamLinks } from "@/lib/team-links";
import { WelcomeTour, type TourKind } from "@/components/welcome/welcome-tour";

export const metadata = { title: "Welcome" };

export default async function WelcomePage({ searchParams }: { searchParams: Promise<{ again?: string }> }) {
  const user = await requireRealUser();
  if (user.role === "BLITZER") redirect(homeFor(user.role));
  const { again } = await searchParams;
  if (!again && !(await needsWelcome(user))) redirect(homeFor(user.role));

  const [oneTime, educational, promotional, settings, links] = await Promise.all([
    isOneTimeMember(user.id, user.role),
    isEducationalVideoTaker(user.id, user.role, user.teams),
    isPromotionalMember(user.id, user.role),
    getOrgSettings(),
    getTeamLinks(),
  ]);
  const kind: TourKind = oneTime
    ? "one-video"
    : educational || user.role === "FOUNDER"
      ? "scripts"
      : promotional
        ? "promo"
        : user.teams.some((team) => team.key === "SCRIPT_WRITER")
          ? "writer"
          : "tasks";

  return (
    <WelcomeTour
      firstName={user.firstName}
      kind={kind}
      phone={settings.contactPhone || "+1 (404) 213-9019"}
      docHref={links.recordingDoc || "/guide"}
    />
  );
}
