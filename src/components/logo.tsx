"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

/** Event the home Search listens to, so the logo resets an active search without a reload. */
export const HOME_EVENT = "mytld:home";

export function Logo() {
  const pathname = usePathname();
  return (
    <Link
      href="/"
      aria-label="my.tld home"
      onClick={(e) => {
        if (pathname !== "/") return; // other pages: normal navigation
        e.preventDefault();
        window.dispatchEvent(new Event(HOME_EVENT));
        window.scrollTo({ top: 0 });
      }}
      className="font-display text-[17px] font-bold tracking-[-0.04em] text-fg"
    >
      my<span className="text-brand">.</span>tld
    </Link>
  );
}
