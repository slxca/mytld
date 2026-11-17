import { notFound } from "next/navigation";
import { auth, hasRole } from "@/auth";
import { PurgeButton } from "@/components/admin/settings-form";
import { fmtNum, Kpi, KpiGrid } from "@/components/admin/widgets";
import { getDataInventory } from "@/lib/admin-data";
import { getSettings } from "@/lib/settings";

export const metadata = { title: "Data · Admin" };

export default async function AdminDataPage() {
  const session = await auth();
  if (!hasRole(session?.user?.role, "admin")) notFound();

  const [settings, inventory] = await Promise.all([getSettings(), getDataInventory()]);

  const periods: [string, string][] = [
    ["Accounts, favorites, API keys", "until deleted by the user or an admin"],
    ["API request log", `${settings.apiLogRetentionDays} days`],
    ["Admin audit log", `${settings.auditLogRetentionDays} days`],
    ["Anonymous daily counters", "40 days"],
    ["Sign-in links", "24 hours"],
  ];

  return (
    <div className="space-y-12">
      <section>
        <p className="max-w-[40rem] text-sm leading-6 text-muted">
          Everything personal lives in these tables. Searches on the website are never stored; only anonymous daily counters are kept.
        </p>
        <div className="mt-5">
          <KpiGrid>
            <Kpi label="Accounts" value={inventory.users} />
            <Kpi label="Favorites" value={inventory.favorites} />
            <Kpi label="API requests" value={inventory.apiRequests} sub={inventory.oldestApiRequest ? `oldest ${inventory.oldestApiRequest.slice(0, 10)}` : "none stored"} />
            <Kpi label="Audit entries" value={inventory.auditEntries} sub={`${fmtNum(inventory.apiKeys)} API keys stored`} />
          </KpiGrid>
        </div>
      </section>

      <section>
        <p className="eyebrow">Retention</p>
        <dl className="mt-3 divide-y divide-line border-y border-line text-sm">
          {periods.map(([k, v]) => (
            <div key={k} className="grid grid-cols-[1fr_auto] gap-4 py-2.5">
              <dt className="text-muted">{k}</dt>
              <dd className="font-mono text-fg">{v}</dd>
            </div>
          ))}
        </dl>
        <p className="mt-3 text-xs text-faint">Retention periods are set under Settings and shown in the privacy policy automatically.</p>
      </section>

      <section>
        <p className="eyebrow">Purge</p>
        <div className="mt-3">
          <PurgeButton />
          <p className="mt-2 text-xs text-faint">Runs automatically every 6 hours. Also removes expired sign-in links.</p>
        </div>
      </section>
    </div>
  );
}
