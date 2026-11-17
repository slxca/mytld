import Link from "next/link";
import { notFound } from "next/navigation";
import { auth, hasRole } from "@/auth";
import { RevokeAppButton } from "@/components/admin/revoke-app-button";
import { RevokeKeyButton } from "@/components/admin/revoke-key-button";
import { UserActions } from "@/components/admin/user-actions";
import { Badge, Chart, fmtNum, Kpi, KpiGrid, Ranking } from "@/components/admin/widgets";
import { getUserDetail, getUserGrants } from "@/lib/admin-data";
import { getSettings } from "@/lib/settings";

export const metadata = { title: "User · Admin" };

const fmtDate = (d: Date | null) => (d ? d.toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" }) : "—");
const fmtDateTime = (d: Date | null) =>
  d ? d.toLocaleString("en-GB", { day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit", timeZone: "UTC" }) + " UTC" : "—";

export default async function AdminUserPage({ params }: PageProps<"/admin/users/[id]">) {
  const session = await auth();
  if (!hasRole(session?.user?.role, "admin")) notFound();

  const { id } = await params;
  const [detail, apps, settings] = await Promise.all([getUserDetail(id), getUserGrants(id), getSettings()]);
  if (!detail) notFound();

  const { user } = detail;
  const self = user.id === session!.user.id;

  const facts: [string, React.ReactNode][] = [
    ["Name", user.name ?? "—"],
    ["Joined", fmtDate(user.createdAt)],
    ["Last seen", fmtDate(user.lastSeenAt)],
    ["Favorites", `${detail.favorites.domains} domains · ${detail.favorites.tlds} endings`],
    ["API access", user.apiEnabled ? "enabled" : "disabled"],
    ["Rate limit", user.apiRateLimit !== null ? `${fmtNum(user.apiRateLimit)}/min (custom)` : `${fmtNum(settings.apiRateLimit)}/min (default)`],
  ];

  if (user.bannedAt) {
    facts.push(["Banned", `${fmtDate(user.bannedAt)}${user.banReason ? ` — ${user.banReason}` : ""}`]);
  }

  return (
    <div className="space-y-12">
      <div>
        <Link href="/admin/users" className="text-sm text-faint hover:text-fg">
          ← All users
        </Link>

        <div className="mt-4 flex flex-wrap items-start justify-between gap-4">
          <div className="min-w-0">
            <h2 className="truncate font-display text-2xl font-bold tracking-[-0.04em]">{user.email ?? user.id}</h2>
            <div className="mt-2 flex flex-wrap items-center gap-1.5">
              <Badge tone={user.role === "admin" ? "brand" : "neutral"}>{user.role}</Badge>
              {self && <Badge>you</Badge>}
              {user.bannedAt && <Badge tone="danger">banned</Badge>}
              {!user.apiEnabled && <Badge tone="warn">api off</Badge>}
            </div>
          </div>

          <UserActions
            user={{
              id: user.id,
              email: user.email,
              role: user.role,
              banned: Boolean(user.bannedAt),
              credits: user.apiCredits,
              apiEnabled: user.apiEnabled,
              rateLimit: user.apiRateLimit,
            }}
            self={self}
            showDetails={false}
            afterDelete="/admin/users"
          />
        </div>
      </div>

      <KpiGrid>
        <Kpi label="Tokens left" value={user.apiCredits} accent />
        <Kpi label="Tokens · 30d" value={detail.tokens30} />
        <Kpi label="Requests · 30d" value={detail.requests30} />
        <Kpi label="API keys" value={detail.keys.length} />
      </KpiGrid>

      <dl className="divide-y divide-line border-y border-line">
        {facts.map(([k, v]) => (
          <div key={k} className="grid grid-cols-[9rem_1fr] gap-4 py-2.5 text-sm">
            <dt className="text-faint">{k}</dt>
            <dd className="truncate text-fg">{v}</dd>
          </div>
        ))}
      </dl>

      <div className="grid gap-12 md:grid-cols-[2fr_1fr]">
        <Chart title="Tokens per day" points={detail.tokensDaily} unit=" tokens" />
        <Ranking title="Responses · 30d" rows={detail.statuses.map((s) => [String(s.status), s.n])} empty="No API requests." />
      </div>

      <section>
        <p className="eyebrow">API keys</p>
        {detail.keys.length === 0 ? (
          <p className="mt-3 text-sm text-faint">No keys.</p>
        ) : (
          <ul className="mt-3 divide-y divide-line rounded-md border border-line bg-surface">
            {detail.keys.map((k) => (
              <li key={k.id} className="flex items-center justify-between gap-4 px-4 py-3">
                <div className="min-w-0">
                  <p className="truncate text-sm text-fg">{k.name}</p>
                  <p className="truncate font-mono text-xs text-faint">
                    {k.prefix}… · created {fmtDate(k.createdAt)} · {k.lastUsedAt ? `last used ${fmtDateTime(k.lastUsedAt)}` : "never used"}
                  </p>
                </div>
                <RevokeKeyButton userId={user.id} keyId={k.id} name={k.name} />
              </li>
            ))}
          </ul>
        )}
      </section>

      <section>
        <p className="eyebrow">Connected apps</p>
        {apps.length === 0 ? (
          <p className="mt-3 text-sm text-faint">No apps connected via OAuth.</p>
        ) : (
          <ul className="mt-3 divide-y divide-line rounded-md border border-line bg-surface">
            {apps.map((a) => (
              <li key={a.id} className="flex items-center justify-between gap-4 px-4 py-3">
                <div className="min-w-0">
                  <p className="truncate text-sm text-fg">{a.name}</p>
                  <p className="truncate font-mono text-xs text-faint">
                    connected {fmtDate(a.createdAt)} · {a.lastUsedAt ? `last used ${fmtDateTime(a.lastUsedAt)}` : "never used"}
                  </p>
                </div>
                <RevokeAppButton userId={user.id} grantId={a.id} name={a.name} />
              </li>
            ))}
          </ul>
        )}
      </section>

      <section>
        <p className="eyebrow">Admin history</p>
        {detail.log.length === 0 ? (
          <p className="mt-3 text-sm text-faint">No admin actions for this user.</p>
        ) : (
          <ul className="mt-3 divide-y divide-line border-y border-line text-sm">
            {detail.log.map((l) => (
              <li key={l.id} className="grid gap-1 py-2.5 sm:grid-cols-[11rem_9rem_1fr] sm:gap-4">
                <span className="font-mono text-xs text-faint">{fmtDateTime(l.createdAt)}</span>
                <span className="font-mono text-xs text-brand">{l.action}</span>
                <span className="truncate text-muted">
                  {l.detail ?? ""}
                  {l.actorEmail && <span className="text-faint"> · by {l.actorEmail}</span>}
                </span>
              </li>
            ))}
          </ul>
        )}
      </section>

      <p className="text-[12px] leading-5 text-faint">
        Shown for support and abuse prevention only. Checked names are not displayed. API logs are deleted after {settings.apiLogRetentionDays} days.
      </p>
    </div>
  );
}
