import Link from "next/link";
import { notFound } from "next/navigation";
import { auth, hasRole } from "@/auth";
import { getAuditLog } from "@/lib/admin-data";
import { getSettings } from "@/lib/settings";

export const metadata = { title: "Audit log · Admin" };

const ACTIONS = ["role", "user", "api", "settings", "data"] as const;

const fmtDateTime = (d: Date) => d.toLocaleString("en-GB", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit", timeZone: "UTC" }) + " UTC";

export default async function AdminAuditPage({ searchParams }: PageProps<"/admin/audit">) {
  const session = await auth();
  if (!hasRole(session?.user?.role, "admin")) notFound();

  const sp = await searchParams;
  const action = ACTIONS.find((a) => a === sp.type);
  const [settings, log] = await Promise.all([getSettings(), getAuditLog({ action, limit: 200 })]);

  return (
    <section>
      <nav className="flex flex-wrap gap-1.5 text-xs" aria-label="Filter">
        {[undefined, ...ACTIONS].map((a) => {
          const active = a === action;
          return (
            <Link
              key={a ?? "all"}
              href={a ? `/admin/audit?type=${a}` : "/admin/audit"}
              className={`rounded border px-2 py-1 font-mono transition-colors ${active ? "border-brand/40 bg-brand/10 text-brand" : "border-line text-faint hover:text-fg"}`}
            >
              {a ?? "all"}
            </Link>
          );
        })}
      </nav>

      {log.length === 0 ? (
        <p className="mt-6 text-sm text-faint">No entries.</p>
      ) : (
        <ul className="mt-5 divide-y divide-line border-y border-line text-sm">
          {log.map((l) => (
            <li key={l.id} className="grid gap-1 py-2.5 sm:grid-cols-[9rem_10rem_1fr] sm:gap-4">
              <span className="font-mono text-xs text-faint">{fmtDateTime(l.createdAt)}</span>
              <span className="font-mono text-xs text-brand">{l.action}</span>
              <span className="min-w-0 truncate text-muted">
                {l.targetId ? (
                  <Link href={`/admin/users/${l.targetId}`} className="text-fg hover:text-brand">
                    {l.targetEmail ?? l.targetId}
                  </Link>
                ) : (
                  l.targetEmail
                )}
                {l.detail && <span> · {l.detail}</span>}
                {l.actorEmail && <span className="text-faint"> · by {l.actorEmail}</span>}
              </span>
            </li>
          ))}
        </ul>
      )}

      <p className="mt-4 text-[12px] leading-5 text-faint">
        Admin actions are logged for accountability (Art. 5(2) GDPR) and deleted after {settings.auditLogRetentionDays} days. Showing the latest 200.
      </p>
    </section>
  );
}
