import Link from "next/link";
import { site } from "@/lib/site";

export function SiteFooter() {
  const links: [string, string][] = [
    ["Privacy", "/privacy"],
    ["Imprint", "/imprint"],
    ["Contact", `mailto:${site.contact}`],
    ...(site.repo ? ([["Source", site.repo]] as [string, string][]) : []),
  ];
  return (
    <footer className="mt-auto">
      <div className="mx-auto flex max-w-[720px] flex-col gap-3 px-5 py-10 sm:flex-row sm:items-center sm:justify-between">
        <p className="eyebrow !text-faint">© {new Date().getFullYear()} my.tld</p>
        <nav className="flex gap-5">
          {links.map(([label, href]) =>
            href.startsWith("/") ? (
              <Link key={label} href={href} className="eyebrow transition-colors hover:!text-fg">
                {label}
              </Link>
            ) : (
              <a key={label} href={href} className="eyebrow transition-colors hover:!text-fg">
                {label}
              </a>
            ),
          )}
        </nav>
      </div>
    </footer>
  );
}
