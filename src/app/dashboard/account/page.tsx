import type { Metadata } from "next";
import { eq } from "drizzle-orm";
import { redirect } from "next/navigation";
import { auth } from "@/auth";
import { DeleteAccountForm } from "@/components/delete-account-form";
import { db, users } from "@/db";

export const metadata: Metadata = { title: "Account · Dashboard" };

const fmt = (d: Date | null) => (d ? d.toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" }) : "—");

export default async function AccountPage() {
  const session = await auth();

  if (!session?.user?.id) {
    redirect("/login?callbackUrl=/dashboard/account");
  }

  const uid = session.user.id;

  const [user] = await db.select({ email: users.email, createdAt: users.createdAt }).from(users).where(eq(users.id, uid)).limit(1);

  if (!user) {
    redirect("/login");
  }

  const rows: [string, string][] = [
    ["Email", user.email ?? "—"],
    ["Member since", fmt(user.createdAt)],
  ];

  return (
    <>
      <section>
        <p className="eyebrow">Profile</p>
        <dl className="mt-3 divide-y divide-line border-y border-line">
          {rows.map(([k, v]) => (
            <div key={k} className="grid gap-1 py-5 sm:grid-cols-[12rem_1fr] sm:items-baseline sm:gap-4">
              <dt className="text-sm text-faint">{k}</dt>
              <dd className="truncate font-display text-xl font-semibold tracking-[-0.02em] text-fg sm:text-2xl">{v}</dd>
            </div>
          ))}
        </dl>
      </section>

      <section className="mt-14">
        <p className="eyebrow">Export</p>
        <p className="mt-2 max-w-[34rem] text-sm leading-6 text-muted">
          Download everything we store about you as JSON: profile, linked sign-in methods, favorites, API keys and API usage (Art. 15 and 20 GDPR).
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
          Permanently deletes your account, linked sign-in methods, saved favorites, API keys and usage history (Art. 17 GDPR). This can&apos;t be undone.
          Favorites stored only in this browser are not affected.
        </p>
        {user.email && <DeleteAccountForm email={user.email} />}
      </section>
    </>
  );
}
