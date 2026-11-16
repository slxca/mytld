import type { Metadata } from "next";
import { count, eq } from "drizzle-orm";
import Link from "next/link";
import { redirect } from "next/navigation";
import { auth } from "@/auth";
import { db, favorites } from "@/db";
import { getUsage } from "@/lib/api-usage";

export const metadata: Metadata = { title: "Dashboard" };

const nf = new Intl.NumberFormat("en-US");

const plural = (n: number, one: string, many: string) => `${nf.format(n)} ${n === 1 ? one : many}`;

export default async function OverviewPage() {
  const session = await auth();

  if (!session?.user?.id) {
    redirect("/login?callbackUrl=/dashboard");
  }

  const uid = session.user.id;

  const [favRows, usage] = await Promise.all([
    db.select({ kind: favorites.kind, n: count() }).from(favorites).where(eq(favorites.userId, uid)).groupBy(favorites.kind),
    getUsage(uid),
  ]);

  const domains = favRows.find((r) => r.kind === "domain")?.n ?? 0;
  const tlds = favRows.find((r) => r.kind === "tld")?.n ?? 0;

  return (
    <div className="grid gap-3 sm:grid-cols-2">
      <Tile href="/favorites" label="Favorites" value={nf.format(domains + tlds)} detail={`${plural(domains, "domain", "domains")} · ${plural(tlds, "ending", "endings")}`} action="Open favorites" />
      <Tile href="/dashboard/api" label="API tokens left" value={nf.format(usage.credits)} detail={`${nf.format(usage.usedToday)} used today · ${nf.format(usage.used30d)} in 30 days`} action="API overview" />
    </div>
  );
}

function Tile({ href, label, value, detail, action }: { href: string; label: string; value: string; detail: string; action: string }) {
  return (
    <Link href={href} className="group flex flex-col rounded-md border border-line bg-surface p-5 transition-colors hover:border-line-strong hover:bg-raised">
      <p className="eyebrow">{label}</p>
      <p className="mt-3 font-display text-[34px] font-bold leading-none tracking-[-0.04em] tabular-nums">{value}</p>
      <p className="mt-2 text-sm text-faint">{detail}</p>
      <p className="mt-5 text-sm text-muted transition-colors group-hover:text-fg">
        {action} <span aria-hidden className="inline-block transition-transform group-hover:translate-x-0.5">→</span>
      </p>
    </Link>
  );
}
