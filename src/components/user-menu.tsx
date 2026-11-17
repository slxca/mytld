"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { signOutAction } from "@/app/actions";
import { Icon } from "@/components/ui/icons";

export function UserMenu({ user, staff = false }: { user: { name: string | null; email: string | null; image: string | null }; staff?: boolean }) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onDown = (e: PointerEvent) => !ref.current?.contains(e.target as Node) && setOpen(false);
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("pointerdown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  const initial = (user.name ?? user.email ?? "?").trim().charAt(0).toUpperCase();

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label="Account"
        className="grid h-7 w-7 place-items-center overflow-hidden rounded-full border border-line-strong bg-raised font-display text-xs font-bold text-fg transition-colors hover:border-faint"
      >
        {user.image ? (
          // eslint-disable-next-line @next/next/no-img-element -- tiny avatar from the OAuth provider
          <img src={user.image} alt="" className="h-full w-full object-cover" referrerPolicy="no-referrer" />
        ) : (
          initial
        )}
      </button>
      {open && (
        <div role="menu" className="absolute right-0 mt-2 w-56 rounded-md border border-line bg-surface py-1 shadow-xl shadow-black/40">
          <div className="border-b border-line px-3 pb-2.5 pt-2">
            {user.name && <p className="truncate text-sm">{user.name}</p>}
            <p className="truncate text-xs text-faint">{user.email}</p>
          </div>
          <Link role="menuitem" href="/dashboard" onClick={() => setOpen(false)} className="flex items-center gap-2.5 px-3 py-2 text-sm text-muted hover:bg-raised hover:text-fg">
            <Icon name="grid" className="h-3.5 w-3.5" />
            Dashboard
          </Link>
          {staff && (
            <Link role="menuitem" href="/admin" onClick={() => setOpen(false)} className="flex items-center gap-2.5 px-3 py-2 text-sm text-muted hover:bg-raised hover:text-fg">
              <Icon name="shield" className="h-3.5 w-3.5" />
              Admin
            </Link>
          )}
          <Link role="menuitem" href="/dashboard/favorites" onClick={() => setOpen(false)} className="flex items-center gap-2.5 px-3 py-2 text-sm text-muted hover:bg-raised hover:text-fg">
            <Icon name="star" className="h-3.5 w-3.5" />
            Favorites
          </Link>
          <form action={signOutAction}>
            <button role="menuitem" className="flex w-full items-center gap-2.5 px-3 py-2 text-left text-sm text-muted hover:bg-raised hover:text-fg">
              <Icon name="logout" className="h-3.5 w-3.5" />
              Sign out
            </button>
          </form>
        </div>
      )}
    </div>
  );
}
