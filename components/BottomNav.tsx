"use client";
// Bottom navigation bar shown on every page except login.
import Link from "next/link";
import { usePathname } from "next/navigation";

const TABS = [
  { href: "/", icon: "🏠", label: "Home" },
  { href: "/log", icon: "🍽️", label: "Log" },
  { href: "/workout", icon: "🏋️", label: "Workout" },
  { href: "/progress", icon: "📈", label: "Progress" },
  { href: "/badges", icon: "🏅", label: "Badges" },
  { href: "/friends", icon: "👥", label: "Friends" },
];

export default function BottomNav() {
  const path = usePathname();
  if (path.startsWith("/login")) return null;
  return (
    <nav className="bottom-nav" aria-label="Main">
      {TABS.map((t) => {
        const active = t.href === "/" ? path === "/" : path.startsWith(t.href);
        return (
          <Link key={t.href} href={t.href} className={active ? "active" : ""} aria-current={active ? "page" : undefined}>
            <span aria-hidden>{t.icon}</span>
            <span>{t.label}</span>
          </Link>
        );
      })}
    </nav>
  );
}
