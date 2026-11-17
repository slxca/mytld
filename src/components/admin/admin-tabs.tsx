"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

type Item = { label: string; href: string; icon: string; admin?: boolean };

const NAV: Item[] = [
  { label: "Overview", href: "/admin", icon: "M2.5 13.5V8M6.5 13.5V3M10.5 13.5V6M14 13.5H2" },
  { label: "Engine", href: "/admin/engine", icon: "M2.5 11a5.5 5.5 0 1 1 11 0M8 11l2.5-3.5M4.5 13.5h7" },
  { label: "API", href: "/admin/api", icon: "M5.5 4 2 8l3.5 4M10.5 4 14 8l-3.5 4" },
  { label: "Users", href: "/admin/users", icon: "M6 7a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5Zm-4.5 6.5c.4-2.3 2.3-3.75 4.5-3.75s4.1 1.45 4.5 3.75M11 2.5a2.5 2.5 0 0 1 0 4.5M12.5 9.9c1 .6 1.8 1.9 2 3.6", admin: true },
  { label: "Data", href: "/admin/data", icon: "M8 2c3 0 5.5.9 5.5 2S11 6 8 6 2.5 5.1 2.5 4 5 2 8 2ZM2.5 4v8c0 1.1 2.5 2 5.5 2s5.5-.9 5.5-2V4M2.5 8c0 1.1 2.5 2 5.5 2s5.5-.9 5.5-2", admin: true },
  { label: "Audit log", href: "/admin/audit", icon: "M3.5 2h7l2 2v10h-9zM6 6.5h4M6 9h4M6 11.5h2.5", admin: true },
  { label: "Settings", href: "/admin/settings", icon: "M8 10a2 2 0 1 0 0-4 2 2 0 0 0 0 4ZM8 1.5v2M8 12.5v2M1.5 8h2M12.5 8h2M3.4 3.4l1.4 1.4M11.2 11.2l1.4 1.4M3.4 12.6l1.4-1.4M11.2 4.8l1.4-1.4", admin: true },
];

const isActive = (path: string, href: string) => (href === "/admin" ? path === href : path.startsWith(href));

/** Sidebar on desktop, scrolling tabs on mobile. Admin-only entries are hidden for analysts. */
export function AdminTabs({ isAdmin }: { isAdmin: boolean }) {
  const path = usePathname();

  return (
    <nav aria-label="Admin" className="no-scrollbar -mx-5 flex gap-1 overflow-x-auto border-b border-line px-5 md:mx-0 md:flex-col md:border-b-0 md:px-0">
      {NAV.filter((n) => isAdmin || !n.admin).map(({ label, href, icon }) => {
        const active = isActive(path, href);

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

/** Page heading from the active nav entry. */
export function AdminTitle() {
  const path = usePathname();
  const label = [...NAV].reverse().find((n) => isActive(path, n.href))?.label ?? "Admin";

  return <h1 className="mb-6 font-display text-2xl font-semibold tracking-[-0.03em]">{label}</h1>;
}
