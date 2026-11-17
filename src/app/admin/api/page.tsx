import Link from "next/link";
import { notFound } from "next/navigation";
import { auth, hasRole } from "@/auth";
import { Badge, Chart, fmtNum, Kpi, KpiGrid, Ranking } from "@/components/admin/widgets";
import { getApiStats, getOAuthStats } from "@/lib/admin-data";
import { getSettings } from "@/lib/settings";

export const metadata = { title: "API · Admin" };

const STATUS_LABEL: Record<number, string> = {
  200: "200 ok",
  400: "400 bad input",
  401: "401 no key",
  402: "402 no tokens",
  403: "403 blocked",
  429: "429 rate limited",
};

export default async function AdminApiPage() {
  const session = await auth();
  if (!hasRole(session?.user?.role, "analyst")) notFound();

  const isAdmin = hasRole(session!.user.role, "admin");
  const [s, oauth, settings] = await Promise.all([getApiStats(30), getOAuthStats(), getSettings()]);

  return (
    <div className="space-y-12">
      <div className="flex flex-wrap items-center gap-2 text-sm text-muted">
        <Badge tone={settings.apiEnabled ? "brand" : "danger"}>{settings.apiEnabled ? "API live" : "API disabled"}</Badge>
        <span>
          {fmtNum(settings.apiRateLimit)} req/min · max {settings.maxTldsPerRequest} TLDs · {fmtNum(settings.defaultCredits)} tokens for new accounts
        </span>
        {isAdmin && (
          <Link href="/admin/settings" className="ml-auto text-faint hover:text-fg">
            Settings →
          </Link>
        )}
      </div>

      <KpiGrid>
        <Kpi label="Tokens today" value={s.tokensToday} sub={`${fmtNum(s.tokens7)} in 7 days`} accent />
        <Kpi label="Tokens · 30d" value={s.tokens} sub={`${fmtNum(s.requests)} requests · ${fmtNum(s.mcpRequests)} via MCP (${fmtNum(s.mcpTokens)} tokens)`} />
        <Kpi label="Active API users" value={s.activeUsers} sub={`${fmtNum(s.keys)} ${s.keys === 1 ? "key" : "keys"} · ${fmtNum(s.keyOwners)} ${s.keyOwners === 1 ? "owner" : "owners"}`} />
        <Kpi label="Success rate" value={`${s.successRate.toFixed(1)}%`} sub={`Ø ${s.avgTlds.toFixed(1)} TLDs per request`} />
      </KpiGrid>

      <div className="grid gap-12 md:grid-cols-2">
        <Chart title="Tokens per day" points={s.tokensDaily} unit=" tokens" />
        <Chart title="Requests per day" points={s.requestsDaily} unit=" requests" />
      </div>

      <div className="grid gap-12 md:grid-cols-3">
        <Ranking title="Responses · 30d" rows={s.statuses.map((r) => [STATUS_LABEL[r.status] ?? String(r.status), r.n])} />
        <Ranking title="Path filters · 30d" rows={s.filters.map((r) => [`/${r.filter}`, r.n])} />
        <Ranking
          title="Token balance"
          rows={[
            ["outstanding", s.outstanding],
            ["API disabled users", s.apiDisabledUsers],
          ]}
        />
      </div>

      <div className="grid gap-12 md:grid-cols-3">
        <Ranking
          title="Connected apps"
          rows={[
            ["active connections", oauth.grants],
            ["users with apps", oauth.users],
          ]}
        />
        <div className="md:col-span-2">
          <Ranking title="Most connected apps" rows={oauth.apps} empty="No apps connected via OAuth yet." />
        </div>
      </div>

      <section>
        <p className="eyebrow">Top consumers · 30d</p>
        {!isAdmin ? (
          <p className="mt-3 text-sm text-faint">Per-user figures are visible to admins only.</p>
        ) : s.top.length === 0 ? (
          <p className="mt-3 text-sm text-faint">No API requests yet.</p>
        ) : (
          <div className="mt-3 overflow-x-auto rounded-md border border-line">
            <table className="w-full min-w-[560px] text-left text-sm">
              <thead className="bg-raised text-xs text-faint">
                <tr>
                  <th className="px-4 py-2 font-normal">User</th>
                  <th className="px-2 py-2 text-right font-normal">Requests</th>
                  <th className="px-2 py-2 text-right font-normal">Tokens used</th>
                  <th className="px-4 py-2 text-right font-normal">Balance</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line bg-surface">
                {s.top.map((u) => (
                  <tr key={u.userId}>
                    <td className="max-w-[260px] truncate px-4 py-2.5">
                      <Link href={`/admin/users/${u.userId}`} className="font-mono text-[13px] text-fg hover:text-brand">
                        {u.email ?? u.userId}
                      </Link>
                    </td>
                    <td className="px-2 py-2.5 text-right font-mono text-xs text-muted">{fmtNum(u.requests)}</td>
                    <td className="px-2 py-2.5 text-right font-mono text-xs text-brand">{fmtNum(u.tokens)}</td>
                    <td className="px-4 py-2.5 text-right font-mono text-xs text-muted">{fmtNum(u.credits)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <p className="text-[12px] leading-5 text-faint">
        API request logs are kept for {settings.apiLogRetentionDays} days and then deleted automatically. Searched names are never shown here.
      </p>
    </div>
  );
}
