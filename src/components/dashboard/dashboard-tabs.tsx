"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const NAV: { label: string; href: string; icon: string }[] = [
  { label: "Overview", href: "/dashboard", icon: "M2.5 2.5h4.25v4.25H2.5zM9.25 2.5h4.25v4.25H9.25zM2.5 9.25h4.25v4.25H2.5zM9.25 9.25h4.25v4.25H9.25z" },
  { label: "Favorites", href: "/dashboard/favorites", icon: "m8 1.75 1.9 3.9 4.3.6-3.1 3 .7 4.25L8 11.5l-3.8 2 .7-4.25-3.1-3 4.3-.6L8 1.75Z" },
  { label: "API", href: "/dashboard/api", icon: "M5.5 4 2 8l3.5 4M10.5 4 14 8l-3.5 4" },
  { label: "Account", href: "/dashboard/account", icon: "M8 8a3 3 0 1 0 0-6 3 3 0 0 0 0 6Zm-5.5 6.5c.5-2.8 2.8-4.5 5.5-4.5s5 1.7 5.5 4.5" },
  { label: "Settings", href: "/dashboard/settings", icon: "M8 10a2 2 0 1 0 0-4 2 2 0 0 0 0 4ZM8 1.5v2M8 12.5v2M1.5 8h2M12.5 8h2M3.4 3.4l1.4 1.4M11.2 11.2l1.4 1.4M3.4 12.6l1.4-1.4M11.2 4.8l1.4-1.4" },
  { label: "Data & privacy", href: "/dashboard/privacy", icon: "M8 1.5 2.75 3.5v4c0 3.2 2.2 5.6 5.25 7 3.05-1.4 5.25-3.8 5.25-7v-4L8 1.5Z" },
];

/** Sidebar on desktop, horizontally scrolling tabs on mobile. */
export function DashboardTabs() {
  const path = usePathname();

  return (
    <nav aria-label="Dashboard" className="no-scrollbar -mx-5 flex gap-1 overflow-x-auto border-b border-line px-5 md:mx-0 md:flex-col md:border-b-0 md:px-0">
      {NAV.map(({ label, href, icon }) => {
        const active = path === href;

        return (
          <Link
            key={href}
            href={href}
            aria-current={active ? "page" : undefined}
            className={`flex shrink-0 items-center gap-2.5 whitespace-nowrap border-b-2 px-2.5 py-2.5 text-sm transition-colors md:rounded-ctl md:border-b-0 md:py-2 ${
              active ? "border-brand text-fg md:bg-raised" : "border-transparent text-muted hover:text-fg md:hover:bg-raised/60"
            }`}
          >
            <svg viewBox="0 0 16 16" className={`hidden h-4 w-4 shrink-0 md:block ${active ? "text-fg" : "text-faint"}`} fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
              <path d={icon} />
            </svg>
            {label}
          </Link>
        );
      })}
    </nav>
  );
}

/** Page heading derived from the active nav entry. */
export function DashboardTitle() {
  const path = usePathname();
  const label = NAV.find((n) => n.href === path)?.label ?? "Dashboard";

  return <h1 className="mb-6 font-display text-2xl font-semibold tracking-[-0.03em]">{label}</h1>;
}
