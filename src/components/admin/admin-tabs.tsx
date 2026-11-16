"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

export function AdminTabs({ isAdmin }: { isAdmin: boolean }) {
  const path = usePathname();
  const tabs: [string, string][] = [["Stats", "/admin"], ...(isAdmin ? ([["Users", "/admin/users"]] as [string, string][]) : [])];
  return (
    <nav className="flex rounded border border-line p-0.5">
      {tabs.map(([label, href]) => (
        <Link
          key={href}
          href={href}
          className={`rounded-[3px] px-3 py-1 font-mono text-[11px] uppercase tracking-wider transition-colors ${
            path === href ? "bg-raised text-fg" : "text-faint hover:text-muted"
          }`}
        >
          {label}
        </Link>
      ))}
    </nav>
  );
}
