"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const ITEMS = [
  { href: "/", label: "Learn", icon: "🏠" },
  { href: "/leaderboard", label: "Leaderboards", icon: "🏆" },
  { href: "/shop", label: "Shop", icon: "🛒" },
  { href: "/profile", label: "Profile", icon: "👤" },
  { href: "/settings", label: "Settings", icon: "⚙️" },
];

function isActive(pathname: string, href: string) {
  return href === "/" ? pathname === "/" : pathname.startsWith(href);
}

/** Desktop: fixed left rail. Hidden on small screens. */
export function Sidebar() {
  const pathname = usePathname();
  return (
    <nav className="sticky top-0 hidden h-screen w-56 shrink-0 flex-col gap-1 border-r-2 border-themed p-4 lg:flex">
      <div className="mb-6 px-3 text-3xl font-black text-feather">lingoal</div>
      {ITEMS.map((item) => {
        const active = isActive(pathname, item.href);
        return (
          <Link
            key={item.href}
            href={item.href}
            className={`flex items-center gap-4 rounded-xl px-3 py-3 text-sm font-extrabold uppercase tracking-wide transition-colors ${
              active
                ? "border-2 border-macaw/40 bg-macaw/10 text-macaw"
                : "border-2 border-transparent text-muted-c hover:bg-surface-alt"
            }`}
          >
            <span className="text-2xl">{item.icon}</span>
            {item.label}
          </Link>
        );
      })}
    </nav>
  );
}

/** Mobile: fixed bottom tab bar. Hidden on large screens. */
export function BottomNav() {
  const pathname = usePathname();
  return (
    <nav className="fixed inset-x-0 bottom-0 z-30 flex items-center justify-around border-t-2 border-themed bg-surface py-2 lg:hidden">
      {ITEMS.map((item) => {
        const active = isActive(pathname, item.href);
        return (
          <Link
            key={item.href}
            href={item.href}
            className={`flex flex-col items-center rounded-lg px-3 py-1 text-2xl ${
              active ? "" : "opacity-50"
            }`}
            aria-label={item.label}
          >
            {item.icon}
          </Link>
        );
      })}
    </nav>
  );
}
