"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const TABS: [string, string][] = [
  ["Overview", "/dashboard"],
  ["API", "/dashboard/api"],
  ["Account", "/dashboard/account"],
];

export function DashboardTabs() {
  const path = usePathname();

  return (
    <nav className="flex border-b border-line" aria-label="Dashboard">
      {TABS.map(([label, href]) => {
        const active = path === href;

        return (
          <Link
            key={href}
            href={href}
            aria-current={active ? "page" : undefined}
            className={`-mb-px border-b-2 px-3 py-2.5 text-sm transition-colors first:pl-0 ${
              active ? "border-brand text-fg" : "border-transparent text-faint hover:text-muted"
            }`}
          >
            {label}
          </Link>
        );
      })}
    </nav>
  );
}
