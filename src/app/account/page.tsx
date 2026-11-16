import type { Metadata } from "next";
import { eq } from "drizzle-orm";
import { redirect } from "next/navigation";
import { auth } from "@/auth";
import { DeleteAccountForm } from "@/components/delete-account-form";
import { accounts, db, favorites, users } from "@/db";

export const metadata: Metadata = { title: "Account", robots: { index: false } };

const fmt = (d: Date | null) => (d ? d.toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" }) : "—");

export default async function AccountPage() {
  const session = await auth();
  if (!session?.user?.id) redirect("/login?callbackUrl=/account");
  const uid = session.user.id;

  const [[user], linked, favs] = await Promise.all([
    db.select({ email: users.email, name: users.name, role: users.role, createdAt: users.createdAt }).from(users).where(eq(users.id, uid)).limit(1),
    db.select({ provider: accounts.provider }).from(accounts).where(eq(accounts.userId, uid)),
    db.select({ id: favorites.id }).from(favorites).where(eq(favorites.userId, uid)),
  ]);
  if (!user) redirect("/login");

  const rows: [string, string][] = [
    ["Email", user.email ?? "—"],
    ["Name", user.name ?? "—"],
    ["Sign-in methods", [...new Set(linked.map((l) => l.provider))].join(", ") || "Email link"],
    ["Role", user.role],
    ["Member since", fmt(user.createdAt)],
    ["Saved favorites", String(favs.length)],
  ];

  return (
    <main className="mx-auto w-full max-w-[720px] flex-1 px-5 pb-24 pt-14 sm:pt-20">
      <p className="eyebrow">Account</p>
      <h1 className="mt-4 font-display text-[40px] font-bold leading-[1.05] tracking-[-0.05em]">Your data, your call.</h1>

      <dl className="mt-10 divide-y divide-line border-y border-line">
        {rows.map(([k, v]) => (
          <div key={k} className="grid grid-cols-[10rem_1fr] gap-4 py-3 text-sm">
            <dt className="text-faint">{k}</dt>
            <dd className="truncate font-mono text-fg">{v}</dd>
          </div>
        ))}
      </dl>

      <section className="mt-14">
        <p className="eyebrow">Export</p>
        <p className="mt-2 max-w-[34rem] text-sm leading-6 text-muted">
          Download everything we store about you as JSON: profile, linked sign-in methods and favorites (Art. 15 and 20 GDPR).
        </p>
        <a
          href="/api/account/export"
          className="mt-4 inline-flex h-10 items-center gap-2 rounded-md border border-line bg-surface px-4 text-sm text-fg transition-colors hover:border-line-strong hover:bg-raised"
        >
          Download my data <span className="font-mono text-faint">.json</span>
        </a>
      </section>

      <section className="mt-14 rounded-md border border-rose-400/20 p-5">
        <p className="eyebrow !text-rose-300/80">Delete account</p>
        <p className="mt-2 max-w-[34rem] text-sm leading-6 text-muted">
          Permanently deletes your account, linked sign-in methods and all saved favorites (Art. 17 GDPR). This can&apos;t be undone. Favorites stored only in this
          browser are not affected.
        </p>
        {user.email && <DeleteAccountForm email={user.email} />}
      </section>
    </main>
  );
}
