"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const NAV: { group: string; items: [href: string, label: string][] }[] = [
  { group: "Getting started", items: [["/docs", "Introduction"], ["/docs/authentication", "Authentication & tokens"]] },
  { group: "REST API", items: [["/docs/api", "Check domains"], ["/docs/errors", "Errors"]] },
  { group: "Integrations", items: [["/docs/mcp", "MCP server"]] },
];

function Links() {
  const path = usePathname();

  return (
    <div className="space-y-6">
      {NAV.map(({ group, items }) => (
        <div key={group}>
          <p className="eyebrow">{group}</p>
          <ul className="mt-2 space-y-0.5">
            {items.map(([href, label]) => {
              const active = path === href;

              return (
                <li key={href}>
                  <Link
                    href={href}
                    aria-current={active ? "page" : undefined}
                    className={`block rounded-md px-2.5 py-1.5 text-sm transition-colors ${active ? "bg-surface text-fg" : "text-muted hover:text-fg"}`}
                  >
                    {label}
                  </Link>
                </li>
              );
            })}
          </ul>
        </div>
      ))}
    </div>
  );
}

export function DocsSidebar() {
  return (
    <>
      {/* mobile: collapsible */}
      <details className="mb-8 rounded-md border border-line lg:hidden">
        <summary className="cursor-pointer px-4 py-3 text-sm text-fg">Docs menu</summary>
        <div className="border-t border-line p-4">
          <Links />
        </div>
      </details>

      <aside className="sticky top-24 hidden h-fit w-52 shrink-0 lg:block">
        <Links />
      </aside>
    </>
  );
}
