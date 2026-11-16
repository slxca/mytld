import { and, count, desc, eq, ilike, isNotNull, isNull, or, type SQL, sql } from "drizzle-orm";
import Link from "next/link";
import { notFound } from "next/navigation";
import { auth, hasRole } from "@/auth";
import { UserActions } from "@/components/admin/user-actions";
import { Badge, fmtNum } from "@/components/admin/widgets";
import { db, type UserRole, userRole, users } from "@/db";

export const metadata = { title: "Users · Admin" };

const PAGE = 25;

const SORTS = {
  joined: desc(users.createdAt),
  seen: sql`${users.lastSeenAt} desc nulls last`,
  tokens: desc(users.apiCredits),
} as const;

type Sort = keyof typeof SORTS;

const fmt = (d: Date | null) => (d ? d.toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "2-digit" }) : "—");

function str(v: string | string[] | undefined) {
  return typeof v === "string" ? v : "";
}

export default async function AdminUsersPage({ searchParams }: PageProps<"/admin/users">) {
  const session = await auth();
  if (!hasRole(session?.user?.role, "admin")) notFound();

  const me = session!.user.id;
  const sp = await searchParams;

  const q = str(sp.q).trim().slice(0, 100);
  const role = (userRole.enumValues as readonly string[]).includes(str(sp.role)) ? (str(sp.role) as UserRole) : null;
  const status = ["active", "banned", "api-off", "api-users"].includes(str(sp.status)) ? str(sp.status) : null;
  const sort: Sort = str(sp.sort) in SORTS ? (str(sp.sort) as Sort) : "joined";
  const page = Math.max(1, Math.min(10_000, Number(sp.page) || 1));

  const where: SQL[] = [];

  if (q) {
    // Escape LIKE wildcards so "%" in the search box is literal.
    const pattern = `%${q.replace(/[\\%_]/g, (c) => `\\${c}`)}%`;
    where.push(or(ilike(users.email, pattern), ilike(users.name, pattern), eq(users.id, q))!);
  }

  if (role) where.push(eq(users.role, role));
  if (status === "banned") where.push(isNotNull(users.bannedAt));
  if (status === "active") where.push(isNull(users.bannedAt));
  if (status === "api-off") where.push(eq(users.apiEnabled, false));
  if (status === "api-users") where.push(sql`exists (select 1 from "api_key" k where k."user_id" = "user"."id")`);

  const cond = where.length ? and(...where) : undefined;

  const [rows, [{ total }]] = await Promise.all([
    db
      .select({
        id: users.id,
        email: users.email,
        name: users.name,
        role: users.role,
        createdAt: users.createdAt,
        lastSeenAt: users.lastSeenAt,
        bannedAt: users.bannedAt,
        credits: users.apiCredits,
        apiEnabled: users.apiEnabled,
        rateLimit: users.apiRateLimit,
        // Qualified explicitly: inside a subquery Drizzle would render users.id as a bare "id".
        keys: sql<number>`(select count(*)::int from "api_key" k where k."user_id" = "user"."id")`,
      })
      .from(users)
      .where(cond)
      .orderBy(SORTS[sort], desc(users.id))
      .limit(PAGE)
      .offset((page - 1) * PAGE),
    db.select({ total: count() }).from(users).where(cond),
  ]);

  const pages = Math.max(1, Math.ceil(total / PAGE));

  const href = (patch: Record<string, string | number | null>) => {
    const params = new URLSearchParams();
    const merged = { q, role, status, sort: sort === "joined" ? null : sort, page: null, ...patch };
    for (const [k, v] of Object.entries(merged)) if (v) params.set(k, String(v));
    const s = params.toString();
    return `/admin/users${s ? `?${s}` : ""}`;
  };

  return (
    <div>
      <form className="flex flex-wrap gap-2" action="/admin/users">
        <input
          name="q"
          defaultValue={q}
          placeholder="Search email, name or id"
          aria-label="Search users"
          className="h-9 min-w-0 flex-1 rounded-md border border-line bg-surface px-3 text-sm outline-none placeholder:text-faint focus:border-line-strong"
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
          <option value="api-users">Has API keys</option>
          <option value="api-off">API disabled</option>
        </select>
        <select name="sort" defaultValue={sort} aria-label="Sort" className="h-9 rounded-md border border-line bg-surface px-2 text-sm text-muted">
          <option value="joined">Newest</option>
          <option value="seen">Last seen</option>
          <option value="tokens">Most tokens</option>
        </select>
        <button className="h-9 rounded-md border border-line px-3 text-sm text-muted hover:text-fg">Apply</button>
      </form>

      <p className="mt-4 text-xs text-faint">
        {fmtNum(total)} {total === 1 ? "user" : "users"}
        {(q || role || status) && (
          <>
            {" · "}
            <Link href="/admin/users" className="hover:text-fg">
              clear filters
            </Link>
          </>
        )}
      </p>

      <div className="mt-3 overflow-x-auto rounded-md border border-line">
        <table className="w-full min-w-[760px] text-left text-sm">
          <thead className="bg-raised text-xs text-faint">
            <tr>
              <th className="px-4 py-2.5 font-normal">User</th>
              <th className="px-2 py-2.5 font-normal">Role</th>
              <th className="px-2 py-2.5 text-right font-normal">Tokens</th>
              <th className="px-2 py-2.5 text-right font-normal">Keys</th>
              <th className="px-2 py-2.5 font-normal">Last seen</th>
              <th className="px-2 py-2.5 font-normal">Joined</th>
              <th className="px-4 py-2.5 text-right font-normal">
                <span className="sr-only">Actions</span>
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-line bg-surface">
            {rows.map((u) => (
              <tr key={u.id} className={u.bannedAt ? "bg-rose-500/[0.04]" : ""}>
                <td className="max-w-[280px] px-4 py-3">
                  <Link href={`/admin/users/${u.id}`} className="block truncate font-mono text-[13px] text-fg hover:text-brand">
                    {u.email ?? "—"}
                  </Link>
                  <p className="flex items-center gap-1.5 truncate text-xs text-faint">
                    {u.name ?? "no name"}
                    {u.id === me && " · you"}
                    {u.bannedAt && <Badge tone="danger">banned</Badge>}
                    {!u.apiEnabled && <Badge tone="warn">api off</Badge>}
                    {u.rateLimit !== null && <Badge>{u.rateLimit}/min</Badge>}
                  </p>
                </td>
                <td className="px-2 py-3">
                  <Badge tone={u.role === "admin" ? "brand" : "neutral"}>{u.role}</Badge>
                </td>
                <td className="px-2 py-3 text-right font-mono text-xs text-muted">{fmtNum(u.credits)}</td>
                <td className="px-2 py-3 text-right font-mono text-xs text-muted">{u.keys}</td>
                <td className="px-2 py-3 font-mono text-xs text-faint">{fmt(u.lastSeenAt)}</td>
                <td className="px-2 py-3 font-mono text-xs text-faint">{fmt(u.createdAt)}</td>
                <td className="px-4 py-3">
                  <UserActions
                    user={{ id: u.id, email: u.email, role: u.role, banned: Boolean(u.bannedAt), credits: u.credits, apiEnabled: u.apiEnabled, rateLimit: u.rateLimit }}
                    self={u.id === me}
                  />
                </td>
              </tr>
            ))}
            {rows.length === 0 && (
              <tr>
                <td colSpan={7} className="px-4 py-10 text-center text-faint">
                  No users match.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {pages > 1 && (
        <div className="mt-4 flex items-center justify-between text-sm">
          {page > 1 ? (
            <Link href={href({ page: page - 1 })} className="text-muted hover:text-fg">
              ← Previous
            </Link>
          ) : (
            <span />
          )}
          <span className="font-mono text-xs text-faint">
            {page} / {pages}
          </span>
          {page < pages ? (
            <Link href={href({ page: page + 1 })} className="text-muted hover:text-fg">
              Next →
            </Link>
          ) : (
            <span />
          )}
        </div>
      )}
    </div>
  );
}
