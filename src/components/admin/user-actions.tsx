"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, useTransition } from "react";
import {
  type ActionResult,
  addCredits,
  adminDeleteUser,
  banUser,
  revokeAllKeys,
  setApiAccess,
  setCredits,
  setRateLimit,
  setRole,
  unbanUser,
} from "@/app/admin/actions";
import type { UserRole } from "@/db/schema";
import { useDialog } from "@/components/ui/dialog";
import { toast } from "@/components/ui/toast";
import { Icon, type IconName } from "@/components/ui/icons";

const ROLES: UserRole[] = ["user", "analyst", "admin"];

export type ActionUser = {
  id: string;
  email: string | null;
  role: UserRole;
  banned: boolean;
  credits: number;
  apiEnabled: boolean;
  rateLimit: number | null;
};

type MenuItem = { label: string; icon: IconName; onSelect: () => void; tone?: "danger" | "warn"; hidden?: boolean } | "sep";

/** Parses "25,000" / "25.000" / "25 000" / "-1000". Returns null for invalid input. */
function parseInteger(input: string): number | null {
  const cleaned = input.replace(/[\s,._]/g, "");
  return /^-?\d+$/.test(cleaned) ? Number(cleaned) : null;
}

export function UserActions({ user, self, showDetails = true, afterDelete }: { user: ActionUser; self: boolean; showDetails?: boolean; afterDelete?: string }) {
  const router = useRouter();
  const { dialog, confirm, prompt } = useDialog();
  const [open, setOpen] = useState(false);
  const [pos, setPos] = useState<{ top: number; right: number } | null>(null);
  const [pending, start] = useTransition();
  const buttonRef = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;

    const close = () => setOpen(false);
    const onDown = (e: PointerEvent) => {
      const t = e.target as Node;
      if (!menuRef.current?.contains(t) && !buttonRef.current?.contains(t)) close();
    };
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && close();

    document.addEventListener("pointerdown", onDown);
    document.addEventListener("keydown", onKey);
    window.addEventListener("scroll", close, true);
    window.addEventListener("resize", close);

    return () => {
      document.removeEventListener("pointerdown", onDown);
      document.removeEventListener("keydown", onKey);
      window.removeEventListener("scroll", close, true);
      window.removeEventListener("resize", close);
    };
  }, [open]);

  const toggle = () => {
    const rect = buttonRef.current?.getBoundingClientRect();
    if (rect) setPos({ top: rect.bottom + 6, right: window.innerWidth - rect.right });
    setOpen((o) => !o);
  };

  const run = (fn: () => Promise<ActionResult>, success: string, onOk?: () => void) => {
    setOpen(false);
    start(async () => {
      try {
        const r = await fn();
        if (!r.ok) return void toast.error("Action failed", r.error);
        toast.success(success, user.email ?? undefined);
        onOk?.();
      } catch {
        toast.error("Something went wrong", "Please try again.");
      }
    });
  };

  const integerError = (allowNegative: boolean) => (v: string) => {
    const n = parseInteger(v);
    if (n === null) return "Enter a whole number.";
    if (!allowNegative && n < 0) return "Must be 0 or more.";
    return null;
  };

  const askInteger = async (title: string, label: string, initial: string, allowNegative: boolean, then: (n: number) => void) => {
    setOpen(false);
    const input = await prompt({ title, label, initial, inputMode: "numeric", validate: integerError(allowNegative) });
    if (input !== null) then(parseInteger(input)!);
  };

  const who = user.email ?? "this user";

  const items: MenuItem[] = [
    {
      label: "Set tokens…",
      icon: "coins",
      onSelect: () =>
        askInteger("Set token balance", `New balance for ${who}`, String(user.credits), false, (n) => run(() => setCredits(user.id, n), `Balance set to ${n.toLocaleString("en-US")} tokens`)),
    },
    {
      label: "Add tokens…",
      icon: "plus",
      onSelect: () =>
        askInteger("Add tokens", `Tokens to add for ${who} (negative to remove)`, "5000", true, (n) => run(() => addCredits(user.id, n), `${n > 0 ? "Added" : "Removed"} ${Math.abs(n).toLocaleString("en-US")} tokens`)),
    },
    {
      label: "Rate limit…",
      icon: "gauge",
      onSelect: async () => {
        setOpen(false);
        const input = await prompt({
          title: "Rate limit",
          label: `Requests per minute for ${who}. Leave empty for the global default.`,
          initial: user.rateLimit ? String(user.rateLimit) : "",
          placeholder: "default",
          inputMode: "numeric",
          allowEmpty: true,
          validate: (v) => {
            const n = parseInteger(v);
            return n === null || n < 1 || n > 10_000 ? "Enter 1–10,000, or leave empty." : null;
          },
        });
        if (input === null) return;
        run(() => setRateLimit(user.id, input ? parseInteger(input)! : null), input ? `Rate limit set to ${input}/min` : "Rate limit reset to default");
      },
    },
    {
      label: user.apiEnabled ? "Disable API access" : "Enable API access",
      icon: "power",
      tone: user.apiEnabled ? "warn" : undefined,
      onSelect: () => run(() => setApiAccess(user.id, !user.apiEnabled), user.apiEnabled ? "API access disabled" : "API access enabled"),
    },
    {
      label: "Revoke all API keys",
      icon: "key",
      tone: "warn",
      onSelect: async () => {
        setOpen(false);
        const ok = await confirm({
          title: "Revoke all API keys?",
          body: `Every key of ${who} stops working immediately.`,
          confirmLabel: "Revoke all",
          tone: "danger",
        });
        if (ok) run(() => revokeAllKeys(user.id), "All API keys revoked");
      },
    },
    "sep",
    ...ROLES.filter((r) => r !== user.role).map(
      (role): MenuItem => ({
        label: `Make ${role}`,
      icon: "shield",
        hidden: self,
        onSelect: async () => {
          setOpen(false);
          if (role === "admin") {
            const ok = await confirm({ title: "Make admin?", body: `${who} will be able to manage all users and settings.`, confirmLabel: "Make admin" });
            if (!ok) return;
          }
          run(() => setRole(user.id, role), `Role changed to ${role}`);
        },
      }),
    ),
    user.banned
      ? { label: "Unban",
      icon: "check", hidden: self, onSelect: () => run(() => unbanUser(user.id), "User unbanned") }
      : {
          label: "Ban…",
      icon: "ban",
          tone: "warn",
          hidden: self,
          onSelect: async () => {
            setOpen(false);
            const reason = await prompt({
              title: `Ban ${who}?`,
              body: "Their sessions end immediately and they can't sign in again.",
              label: "Reason (optional, visible to admins)",
              allowEmpty: true,
              multiline: true,
              confirmLabel: "Ban user",
              tone: "danger",
            });
            if (reason !== null) run(() => banUser(user.id, reason), "User banned");
          },
        },
    {
      label: "Delete account…",
      icon: "trash",
      tone: "danger",
      hidden: self,
      onSelect: async () => {
        setOpen(false);
        const ok = await confirm({
          title: "Delete account?",
          body: `${who} and all their data (favorites, API keys, API logs) are deleted permanently. This can't be undone.`,
          confirmLabel: "Delete permanently",
          tone: "danger",
        });
        if (ok) run(() => adminDeleteUser(user.id), "Account deleted", afterDelete ? () => router.push(afterDelete) : undefined);
      },
    },
  ];

  const visible = items.filter((i) => i === "sep" || !i.hidden);

  return (
    <div className="flex flex-col items-end gap-1">
      {dialog}
      <div className="flex items-center gap-1.5">
        {showDetails && (
          <Link href={`/admin/users/${user.id}`} className="inline-flex h-7 items-center rounded border border-line px-2 text-xs text-muted hover:text-fg">
            Details
          </Link>
        )}
        <button
          ref={buttonRef}
          type="button"
          onClick={toggle}
          disabled={pending}
          aria-haspopup="menu"
          aria-expanded={open}
          aria-label={`Actions for ${who}`}
          className="grid h-7 w-7 place-items-center rounded border border-line text-muted hover:border-line-strong hover:text-fg disabled:opacity-50"
        >
          {pending ? (
            <span className="h-3 w-3 animate-spin rounded-full border border-faint border-t-transparent" />
          ) : (
            <svg viewBox="0 0 16 16" className="h-3.5 w-3.5" fill="currentColor" aria-hidden>
              <circle cx="3" cy="8" r="1.4" />
              <circle cx="8" cy="8" r="1.4" />
              <circle cx="13" cy="8" r="1.4" />
            </svg>
          )}
        </button>
      </div>

      {open && pos && (
        <div
          ref={menuRef}
          role="menu"
          style={{ top: pos.top, right: pos.right }}
          className="fixed z-50 w-52 rounded-md border border-line bg-surface py-1 text-left shadow-xl shadow-black/40"
        >
          {visible.map((item, i) =>
            item === "sep" ? (
              <div key={`sep-${i}`} className="my-1 border-t border-line" />
            ) : (
              <button
                key={item.label}
                role="menuitem"
                type="button"
                onClick={item.onSelect}
                className={`flex w-full items-center gap-2.5 px-3 py-1.5 text-left text-sm hover:bg-raised ${
                  item.tone === "danger" ? "text-rose-300" : item.tone === "warn" ? "text-amber-200/90" : "text-muted hover:text-fg"
                }`}
              >
                <Icon name={item.icon} className="h-3.5 w-3.5 opacity-80" />
                {item.label}
              </button>
            ),
          )}
        </div>
      )}

    </div>
  );
}
