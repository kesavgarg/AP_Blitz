import { NextRequest, NextResponse } from "next/server";
import { getSessionUser } from "@/lib/auth";
import { getTeamLinks } from "@/lib/team-links";

/** One address for the new member guide: the uploaded PDF, or the guide page until there is one. */
export async function GET(req: NextRequest) {
  const user = await getSessionUser();
  if (!user) return NextResponse.redirect(new URL("/login", req.url));
  if (user.role === "BLITZER") return NextResponse.redirect(new URL("/student/dashboard", req.url));
  const { guidePdf } = await getTeamLinks();
  return NextResponse.redirect(new URL(guidePdf ? `/api/files/${guidePdf}` : "/guide", req.url));
}
