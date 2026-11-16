import { and, count, desc, eq, ilike, isNotNull, isNull, or, type SQL } from "drizzle-orm";
import Link from "next/link";
import { notFound } from "next/navigation";
import { auth, hasRole } from "@/auth";
import { UserActions } from "@/components/admin/user-actions";
import { adminLog, db, favorites, type UserRole, userRole, users } from "@/db";

const PAGE = 25;
const fmt = (d: Date | null) => (d ? d.toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "2-digit" }) : "—");

export default async function AdminUsersPage({ searchParams }: PageProps<"/admin/users">) {
  const session = await auth();
  if (!hasRole(session?.user?.role, "admin")) notFound();
  const me = session!.user.id;

  const sp = await searchParams;
  const q = typeof sp.q === "string" ? sp.q.trim().slice(0, 100) : "";
  const role = typeof sp.role === "string" && (userRole.enumValues as readonly string[]).includes(sp.role) ? (sp.role as UserRole) : null;
  const status = sp.status === "banned" || sp.status === "active" ? sp.status : null;
  const page = Math.max(1, Number(sp.page) || 1);

  const where: SQL[] = [];
  if (q) {
    const like = `%${q.replace(/[%_\\]/g, (c) => `\\${c}`)}%`;
    where.push(or(ilike(users.email, like), ilike(users.name, like))!);
  }
  if (role) where.push(eq(users.role, role));
  if (status === "banned") where.push(isNotNull(users.bannedAt));
  if (status === "active") where.push(isNull(users.bannedAt));
  const cond = where.length ? and(...where) : undefined;

  const favCount = db.$with("fav_count").as(db.select({ userId: favorites.userId, n: count().as("n") }).from(favorites).groupBy(favorites.userId));

  const [rows, [{ total }], log] = await Promise.all([
    db
      .with(favCount)
      .select({
        id: users.id,
        email: users.email,
        name: users.name,
        role: users.role,
        createdAt: users.createdAt,
        lastSeenAt: users.lastSeenAt,
        bannedAt: users.bannedAt,
        banReason: users.banReason,
        favs: favCount.n,
      })
      .from(users)
      .leftJoin(favCount, eq(favCount.userId, users.id))
      .where(cond)
      .orderBy(desc(users.createdAt))
      .limit(PAGE)
      .offset((page - 1) * PAGE),
    db.select({ total: count() }).from(users).where(cond),
    db.select().from(adminLog).orderBy(desc(adminLog.createdAt)).limit(15),
  ]);
  const pages = Math.max(1, Math.ceil(total / PAGE));

  const href = (patch: Record<string, string | number | null>) => {
    const p = new URLSearchParams();
    const next = { q, role, status, page, ...patch };
    for (const [k, v] of Object.entries(next)) if (v && !(k === "page" && v === 1)) p.set(k, String(v));
    const s = p.toString();
    return `/admin/users${s ? `?${s}` : ""}`;
  };

  return (
    <div className="space-y-12">
      <form className="flex flex-wrap items-center gap-2" action="/admin/users">
        <input
          name="q"
          defaultValue={q}
          placeholder="Search email or name"
          aria-label="Search users"
          className="h-9 min-w-56 flex-1 rounded-md border border-line bg-surface px-3 text-sm outline-none placeholder:text-faint focus:border-brand/60"
        />
        <select name="role" defaultValue={role ?? ""} aria-label="Role" className="h-9 rounded-md border border-line bg-surface px-2 text-sm text-muted">
          <option value="">All roles</option>
          {userRole.enumValues.map((r) => (
            <option key={r} value={r}>
              {r}
            </option>
          ))}
        </select>
        <select name="status" defaultValue={status ?? ""} aria-label="Status" className="h-9 rounded-md border border-line bg-surface px-2 text-sm text-muted">
          <option value="">Any status</option>
          <option value="active">Active</option>
          <option value="banned">Banned</option>
        </select>
        <button className="h-9 rounded-md border border-line bg-raised px-3 text-sm hover:border-line-strong">Filter</button>
        <span className="ml-auto font-mono text-xs text-faint">{total} users</span>
      </form>

      <div className="overflow-x-auto rounded-md border border-line">
        <table className="w-full min-w-[760px] text-sm">
          <thead>
            <tr className="border-b border-line text-left text-xs text-faint">
              <th className="px-4 py-2.5 font-normal">User</th>
              <th className="px-2 py-2.5 font-normal">Role</th>
              <th className="px-2 py-2.5 font-normal">Joined</th>
              <th className="px-2 py-2.5 font-normal">Last seen</th>
              <th className="px-2 py-2.5 text-right font-normal">Favs</th>
              <th className="px-4 py-2.5 text-right font-normal">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-line bg-surface">
            {rows.map((u) => (
              <tr key={u.id} className={u.bannedAt ? "bg-rose-500/[0.04]" : ""}>
                <td className="max-w-[260px] px-4 py-3">
                  <p className="truncate font-mono text-[13px] text-fg">{u.email ?? "—"}</p>
                  <p className="truncate text-xs text-faint">
                    {u.name ?? "no name"}
                    {u.id === me && " · you"}
                    {u.bannedAt && <span className="text-rose-300"> · banned {fmt(u.bannedAt)}{u.banReason ? ` — ${u.banReason}` : ""}</span>}
                  </p>
                </td>
                <td className="px-2 py-3" colSpan={1}>
                  <span className="font-mono text-xs text-muted">{u.role}</span>
                </td>
                <td className="px-2 py-3 font-mono text-xs text-faint">{fmt(u.createdAt)}</td>
                <td className="px-2 py-3 font-mono text-xs text-faint">{fmt(u.lastSeenAt)}</td>
                <td className="px-2 py-3 text-right font-mono text-xs text-muted">{u.favs ?? 0}</td>
                <td className="px-4 py-3">
                  <UserActions user={{ id: u.id, email: u.email, role: u.role, banned: Boolean(u.bannedAt) }} self={u.id === me} />
                </td>
              </tr>
            ))}
            {rows.length === 0 && (
              <tr>
                <td colSpan={6} className="px-4 py-10 text-center text-faint">
                  No users match.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {pages > 1 && (
        <div className="flex items-center justify-between font-mono text-xs text-faint">
          {page > 1 ? <Link href={href({ page: page - 1 })} className="hover:text-fg">← Prev</Link> : <span />}
          <span>
            Page {page} / {pages}
          </span>
          {page < pages ? <Link href={href({ page: page + 1 })} className="hover:text-fg">Next →</Link> : <span />}
        </div>
      )}

      <section>
        <p className="eyebrow">Audit log</p>
        {log.length === 0 ? (
          <p className="mt-3 text-sm text-faint">No admin actions yet.</p>
        ) : (
          <ul className="mt-3 divide-y divide-line rounded-md border border-line bg-surface font-mono text-xs">
            {log.map((l) => (
              <li key={l.id} className="flex flex-wrap gap-x-3 px-4 py-2.5">
                <span className="text-faint">{l.createdAt.toISOString().slice(0, 16).replace("T", " ")}</span>
                <span className="text-muted">{l.actorEmail ?? "deleted admin"}</span>
                <span className="text-fg">{l.action}</span>
                <span className="text-muted">{l.targetEmail ?? l.targetId}</span>
                {l.detail && <span className="text-faint">{l.detail}</span>}
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
