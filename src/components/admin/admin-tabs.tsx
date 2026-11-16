"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

export function AdminTabs({ isAdmin }: { isAdmin: boolean }) {
  const path = usePathname();

  const tabs: [string, string][] = [
    ["Overview", "/admin"],
    ["API", "/admin/api"],
    ...(isAdmin
      ? ([
          ["Users", "/admin/users"],
          ["Data", "/admin/data"],
          ["Audit log", "/admin/audit"],
          ["Settings", "/admin/settings"],
        ] as [string, string][])
      : []),
  ];

  return (
    <nav className="no-scrollbar flex overflow-x-auto overflow-y-hidden border-b border-line" aria-label="Admin">
      {tabs.map(([label, href]) => {
        const active = href === "/admin" ? path === href : path.startsWith(href);

        return (
          <Link
            key={href}
            href={href}
            aria-current={active ? "page" : undefined}
            className={`shrink-0 border-b-2 px-3 py-2.5 text-sm transition-colors first:pl-0 ${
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
