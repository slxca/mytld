"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { LogoMark } from "./logo-mark";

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
      className="inline-flex items-center gap-2 font-display text-[17px] font-bold tracking-[-0.04em] text-fg"
    >
      <LogoMark size={22} />
      <span>
        my<span className="text-brand">.</span>tld
      </span>
    </Link>
  );
}
