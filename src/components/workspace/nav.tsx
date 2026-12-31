"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { logoutAction } from "@/actions/auth";
import { Icon, type IconName } from "@/components/ui/icon";
import { cn } from "@/lib/utils";

export type NavItem = {
  href: string;
  label: string;
  icon: IconName;
  badge?: number;
  /** Opens in a new tab. */
  external?: boolean;
};

const MOBILE_SLOTS = 4;

function itemActive(path: string, href: string) {
  if (href === "/workspace" || href === "/student/dashboard" || href === "/admin") return path === href;
  return path === href || path.startsWith(`${href}/`);
}

export function WorkspaceNav({
  items,
  name,
  roleLabel,
  home = "/workspace",
  mobile,
}: {
  items: NavItem[];
  name: string;
  roleLabel: string;
  home?: string;
  /** The pages worth a thumb tap on a phone. The rest sit behind More. */
  mobile?: string[];
}) {
  const path = usePathname();
  const [openAt, setOpenAt] = useState<string | null>(null);
  // Going to another page closes the sheet.
  const more = openAt === path;
  const quick = (mobile ?? []).map((href) => items.find((item) => item.href === href)).filter((item): item is NavItem => Boolean(item));
  const bar = (quick.length ? quick : items).slice(0, MOBILE_SLOTS);
  const rest = items.filter((item) => !bar.includes(item));

  useEffect(() => {
    if (!more) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpenAt(null);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [more]);

  const row = (item: NavItem) => {
    const active = !item.external && itemActive(path, item.href);
    return (
      <Link
        key={item.href}
        href={item.href}
        prefetch={item.external ? false : undefined}
        {...(item.external ? { target: "_blank", rel: "noopener" } : {})}
        aria-current={active ? "page" : undefined}
        className={cn(
          "flex items-center gap-3 rounded-2xl px-3.5 py-2.5 text-[0.95rem] font-medium",
          active ? "bg-volt text-[#170a03]" : "text-paper/75 hover:bg-white/7 hover:text-paper",
        )}
      >
        <Icon name={item.icon} />
        <span className="flex-1 truncate">{item.label}</span>
        {item.external ? <Icon name="external" className="h-4 w-4 opacity-50" /> : null}
        {item.badge ? (
          <span className={cn("grid min-w-5 place-items-center rounded-full px-1.5 text-xs font-bold", active ? "bg-black/20" : "bg-rose text-[#2a0714]")}>
            {item.badge > 99 ? "99+" : item.badge}
          </span>
        ) : null}
      </Link>
    );
  };

  const account = (
    <form action={logoutAction} className="flex items-center gap-3">
      <span className="min-w-0 flex-1">
        <span className="block truncate text-sm font-semibold text-paper">{name}</span>
        <span className="block truncate text-xs text-paper/55">{roleLabel}</span>
      </span>
      <button className="inline-flex items-center gap-2 rounded-full px-3 py-2 text-sm text-paper/65 hover:text-paper" title="Sign out">
        <Icon name="logout" />
        <span className="sr-only">Sign out</span>
      </button>
    </form>
  );

  return (
    <>
      <aside className="sticky top-0 hidden h-screen w-66 shrink-0 flex-col border-r border-white/8 bg-black/35 md:flex">
        <div className="flex items-center justify-between px-5 pb-3 pt-5">
          <Link href={home} aria-label="Workspace home">
            <Image src="/logo-ap-blitz.png" alt="AP Blitz" width={60} height={60} className="h-15 w-15 rounded-full object-cover" />
          </Link>
          <Link href="/?view=site" className="rounded-full px-3 py-2 text-sm text-paper/60 hover:text-paper">
            View site
          </Link>
        </div>
        <nav aria-label="Workspace" className="flex-1 space-y-0.5 overflow-y-auto px-3 pb-4">
          {items.map(row)}
        </nav>
        <div className="border-t border-white/8 p-4">{account}</div>
      </aside>

      {more ? (
        <div className="fixed inset-0 z-40 bg-black/60 backdrop-blur-sm md:hidden" onClick={() => setOpenAt(null)}>
          <div
            id="more-menu"
            className="popup-in absolute inset-x-3 bottom-24 max-h-[70vh] overflow-y-auto rounded-[1.8rem] bg-[#1a1a1e]/95 p-3 shadow-2xl ring-1 ring-white/12 backdrop-blur-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <nav aria-label="More pages" className="space-y-0.5">
              {rest.map(row)}
              {row({ href: "/?view=site", label: "View the public site", icon: "globe" })}
            </nav>
            <div className="mt-2 border-t border-white/10 px-2 pt-3">{account}</div>
          </div>
        </div>
      ) : null}

      <nav
        aria-label="Quick pages"
        className="fixed inset-x-3 bottom-[max(0.75rem,env(safe-area-inset-bottom))] z-50 grid auto-cols-fr grid-flow-col rounded-[1.7rem] bg-[#1a1a1e]/85 p-1.5 shadow-2xl ring-1 ring-white/12 backdrop-blur-2xl md:hidden"
      >
        {bar.map((item) => {
          const active = !item.external && !more && itemActive(path, item.href);
          return (
            <Link
              key={item.href}
              href={item.href}
              aria-current={active ? "page" : undefined}
              className={cn(
                "relative flex min-w-0 flex-col items-center gap-1 rounded-[1.3rem] px-1 py-2 text-[0.7rem] font-medium",
                active ? "bg-volt text-[#170a03]" : "text-paper/70",
              )}
            >
              <Icon name={item.icon} className="h-5 w-5" />
              <span className="max-w-full truncate">{item.label}</span>
              {item.badge ? <span className="absolute right-3 top-1.5 h-2 w-2 rounded-full bg-rose" /> : null}
            </Link>
          );
        })}
        <button
          type="button"
          aria-expanded={more}
          aria-controls="more-menu"
          onClick={() => setOpenAt(more ? null : path)}
          className={cn(
            "relative flex flex-col items-center gap-1 rounded-[1.3rem] px-1 py-2 text-[0.7rem] font-medium",
            more ? "bg-white/12 text-paper" : "text-paper/70",
          )}
        >
          <Icon name="settings" className="h-5 w-5" />
          More
          {rest.some((item) => item.badge) ? <span className="absolute right-3 top-1.5 h-2 w-2 rounded-full bg-rose" /> : null}
        </button>
      </nav>
    </>
  );
}
