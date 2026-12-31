"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { BrandMark } from "@/components/brand";
import { SearchButton } from "@/components/public/search-dialog";
import { cn } from "@/lib/utils";

export function PublicHeader({ signedIn, accountHref }: { signedIn: boolean; accountHref: string }) {
  const path = usePathname();
  const links = [
    { href: "/videos", label: "Videos" },
    { href: "/exams", label: "Exams" },
    { href: "/join", label: "Join" },
    { href: "/about", label: "About" },
  ];

  return (
    <header className="sticky top-0 z-30 px-3 pt-3">
      <div className="glass liquid header-tighten mx-auto flex h-16 max-w-6xl items-center justify-between gap-2 rounded-full pl-2 pr-2.5">
        <BrandMark size="xs" href="/?view=site" />
        <nav className="flex items-center gap-0.5 sm:gap-1" aria-label="Primary">
          {links.map((link) => {
            const active = path === link.href || path.startsWith(`${link.href}/`);
            return (
              <Link
                key={link.href}
                href={link.href}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "rounded-full px-2 py-2 text-sm font-medium sm:px-4",
                  // Room for the wider account button on a phone.
                  link.href === "/about" && "max-sm:hidden",
                  link.href === "/join" && (signedIn ? "max-sm:hidden" : "max-[374px]:hidden"),
                  active ? "bg-white/12 text-paper" : "text-paper/70 hover:text-paper",
                )}
              >
                {link.label}
              </Link>
            );
          })}
          <SearchButton className="max-sm:h-9 max-sm:w-9" />
          <Link href={signedIn ? accountHref : "/login"} className="velour ml-0.5 shrink-0 !px-3.5 !py-2.5 !text-sm sm:ml-1 sm:!px-4">
            {signedIn ? (accountHref.startsWith("/student") ? "Dashboard" : "Workspace") : "Log in"}
          </Link>
        </nav>
      </div>
    </header>
  );
}
