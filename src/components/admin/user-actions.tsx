"use client";

import { useState, useTransition } from "react";
import { type ActionResult, adminDeleteUser, banUser, setRole, unbanUser } from "@/app/admin/actions";
import type { UserRole } from "@/db/schema";

const ROLES: UserRole[] = ["user", "analyst", "admin"];

export function UserActions({ user, self }: { user: { id: string; email: string | null; role: UserRole; banned: boolean }; self: boolean }) {
  const [pending, start] = useTransition();
  const [error, setError] = useState<string | null>(null);

  const run = (fn: () => Promise<ActionResult>) =>
    start(async () => {
      setError(null);
      const r = await fn();
      if (!r.ok) setError(r.error);
    });

  if (self) return <p className="text-right text-xs text-faint">—</p>;

  return (
    <div className="flex flex-col items-end gap-1">
      <div className={`flex items-center gap-1.5 ${pending ? "opacity-50" : ""}`}>
        <select
          value={user.role}
          disabled={pending}
          aria-label={`Role of ${user.email}`}
          onChange={(e) => {
            const role = e.target.value as UserRole;
            if (role === "admin" && !confirm(`Make ${user.email} an admin? Admins can manage all users.`)) return;
            run(() => setRole(user.id, role));
          }}
          className="h-7 rounded border border-line bg-bg px-1.5 font-mono text-xs text-muted"
        >
          {ROLES.map((r) => (
            <option key={r} value={r}>
              {r}
            </option>
          ))}
        </select>
        {user.banned ? (
          <button type="button" disabled={pending} onClick={() => run(() => unbanUser(user.id))} className="h-7 rounded border border-line px-2 text-xs text-muted hover:text-fg">
            Unban
          </button>
        ) : (
          <button
            type="button"
            disabled={pending}
            onClick={() => {
              const reason = prompt(`Ban ${user.email}? Their sessions end immediately.\n\nReason (optional):`);
              if (reason !== null) run(() => banUser(user.id, reason));
            }}
            className="h-7 rounded border border-line px-2 text-xs text-amber-200/80 hover:border-amber-300/40"
          >
            Ban
          </button>
        )}
        <button
          type="button"
          disabled={pending}
          onClick={() => {
            if (confirm(`Permanently delete ${user.email} and all their data? This can't be undone.`)) run(() => adminDeleteUser(user.id));
          }}
          className="h-7 rounded border border-line px-2 text-xs text-rose-300/80 hover:border-rose-400/40"
        >
          Delete
        </button>
      </div>
      {error && <p className="text-xs text-rose-300">{error}</p>}
    </div>
  );
}
