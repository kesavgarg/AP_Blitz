"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef } from "react";
import { BrandMark } from "@/components/brand";
import { cn } from "@/lib/utils";

export function AdminNav({ links }: { links: { href: string; label: string; badge: number }[] }) {
  const path = usePathname();
  const navRef = useRef<HTMLElement>(null);

  // On a phone the bar scrolls sideways, so bring the current tab into view.
  useEffect(() => {
    const nav = navRef.current;
    const tab = nav?.querySelector<HTMLElement>("[aria-current=page]");
    if (nav && tab) nav.scrollLeft = tab.offsetLeft - nav.offsetLeft - (nav.clientWidth - tab.clientWidth) / 2;
  }, [path]);

  return (
    <div className="sticky top-0 z-30 px-3 pt-3">
      <div className="glass liquid header-tighten mx-auto flex max-w-6xl items-center gap-2 rounded-full py-1.5 pl-2 pr-2">
        <BrandMark size="xs" href="/admin" />
        <nav ref={navRef} aria-label="Admin" className="flex min-w-0 flex-1 items-center gap-0.5 overflow-x-auto [scrollbar-width:none]">
          {links.map((link) => {
            const active = link.href === "/admin" ? path === link.href : path.startsWith(link.href);
            return (
              <Link
                key={link.href}
                href={link.href}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "inline-flex shrink-0 items-center gap-2 rounded-full px-3.5 py-2 text-sm font-medium",
                  active ? "bg-white/14 text-paper" : "text-paper/70 hover:text-paper",
                )}
              >
                {link.label}
                {link.badge ? (
                  <span className="grid min-w-5 place-items-center rounded-full bg-rose px-1.5 text-xs font-bold text-[#2a0714]">{link.badge}</span>
                ) : null}
              </Link>
            );
          })}
        </nav>
        <Link href="/workspace" className="velour !px-4 !py-2.5 !text-sm">
          Workspace
        </Link>
      </div>
    </div>
  );
}
