import Link from "next/link";
import { site } from "@/lib/site";

export function SiteFooter() {
  return (
    <footer className="mt-auto">
      <div className="mx-auto flex max-w-[1120px] flex-col gap-3 px-5 py-10 sm:flex-row sm:items-center sm:justify-between">
        <p className="eyebrow !text-faint">© {new Date().getFullYear()} my.tld</p>
        <nav className="flex gap-5">
          <a
            href={site.github}
            target="_blank"
            rel="noopener noreferrer"
            title="Source code on GitHub"
            className="eyebrow transition-colors hover:!text-fg"
          >
            Open source
          </a>
          <Link href="/datenschutz" className="eyebrow transition-colors hover:!text-fg">
            Datenschutz
          </Link>
          <Link href="/impressum" className="eyebrow transition-colors hover:!text-fg">
            Impressum
          </Link>
        </nav>
      </div>
    </footer>
  );
}
