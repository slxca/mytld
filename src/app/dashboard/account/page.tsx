import type { Metadata } from "next";
import { eq } from "drizzle-orm";
import { redirect } from "next/navigation";
import { auth } from "@/auth";
import { Card, CardHeader } from "@/components/ui/primitives";
import { accounts, db, users } from "@/db";

export const metadata: Metadata = { title: "Account · Dashboard" };

const fmt = (d: Date | null) => (d ? d.toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" }) : "—");

const PROVIDERS: Record<string, string> = { github: "GitHub", google: "Google", resend: "Email link" };

export default async function AccountPage() {
  const session = await auth();

  if (!session?.user?.id) {
    redirect("/login?callbackUrl=/dashboard/account");
  }

  const uid = session.user.id;

  const [[user], linked] = await Promise.all([
    db.select({ email: users.email, name: users.name, image: users.image, createdAt: users.createdAt, role: users.role }).from(users).where(eq(users.id, uid)).limit(1),
    db.select({ provider: accounts.provider }).from(accounts).where(eq(accounts.userId, uid)),
  ]);

  if (!user) {
    redirect("/login");
  }

  // Magic-link users have no account row; their email is the sign-in method.
  const methods = linked.length ? linked.map((a) => PROVIDERS[a.provider] ?? a.provider) : ["Email link"];

  const rows: [string, string][] = [
    ["Name", user.name ?? "—"],
    ["Email", user.email ?? "—"],
    ["Role", user.role],
    ["Member since", fmt(user.createdAt)],
  ];

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader title="Profile" description="From your sign-in provider." />
        <div className="flex items-center gap-4 px-5 pt-5">
          {user.image ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={user.image} alt="" className="h-12 w-12 rounded-full border border-line" referrerPolicy="no-referrer" />
          ) : (
            <span className="grid h-12 w-12 place-items-center rounded-full border border-line bg-raised font-display text-lg text-muted">
              {(user.name ?? user.email ?? "?").slice(0, 1).toUpperCase()}
            </span>
          )}
          <div className="min-w-0">
            <p className="truncate text-[15px] font-medium text-fg">{user.name ?? user.email}</p>
            {user.name && <p className="truncate text-[13px] text-muted">{user.email}</p>}
          </div>
        </div>
        <dl className="mt-4 divide-y divide-line border-t border-line text-sm">
          {rows.map(([k, v]) => (
            <div key={k} className="grid grid-cols-[9rem_1fr] gap-4 px-5 py-3">
              <dt className="text-faint">{k}</dt>
              <dd className="truncate text-fg">{v}</dd>
            </div>
          ))}
        </dl>
      </Card>

      <Card>
        <CardHeader title="Sign-in methods" description="Any of these signs you into this account." />
        <ul className="divide-y divide-line text-sm">
          {[...new Set(methods)].map((m) => (
            <li key={m} className="flex items-center justify-between px-5 py-3">
              <span className="text-fg">{m}</span>
              <span className="inline-flex items-center gap-1.5 text-[12px] text-ok">
                <span className="h-1.5 w-1.5 rounded-full bg-ok" aria-hidden /> Connected
              </span>
            </li>
          ))}
        </ul>
      </Card>
    </div>
  );
}
