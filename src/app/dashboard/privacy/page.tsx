import type { Metadata } from "next";
import { eq } from "drizzle-orm";
import { redirect } from "next/navigation";
import { auth } from "@/auth";
import { DeleteAccountForm } from "@/components/delete-account-form";
import { buttonClass, Card, CardHeader } from "@/components/ui/primitives";
import { db, users } from "@/db";

export const metadata: Metadata = { title: "Data & privacy · Dashboard" };

export default async function PrivacyPage() {
  const session = await auth();

  if (!session?.user?.id) {
    redirect("/login?callbackUrl=/dashboard/privacy");
  }

  const [user] = await db.select({ email: users.email }).from(users).where(eq(users.id, session.user.id)).limit(1);

  if (!user) {
    redirect("/login");
  }

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader
          title="Export your data"
          description="Everything we store about you as JSON: profile, sign-in methods, favorites, API keys, connected apps and API usage (Art. 15 and 20 GDPR)."
        />
        <div className="px-5 py-4">
          <a href="/api/account/export" className={buttonClass("secondary", "md")}>
            Download my data <span className="font-mono text-faint">.json</span>
          </a>
        </div>
      </Card>

      <Card>
        <CardHeader title="What we don't store" />
        <ul className="space-y-1.5 px-5 py-4 text-sm text-muted">
          <li>· Your searches. Recent searches stay in your browser.</li>
          <li>· Who looked up which domain. The cache only knows a domain&apos;s status.</li>
          <li>· Tracking or ad cookies. There are none.</li>
        </ul>
      </Card>

      <section className="rounded-card border border-danger/25 bg-danger/[0.03]">
        <div className="border-b border-danger/20 px-5 py-4">
          <h2 className="text-sm font-semibold text-danger">Delete account</h2>
          <p className="mt-0.5 max-w-[34rem] text-[13px] leading-6 text-muted">
            Permanently deletes your account, linked sign-in methods, saved favorites, API keys, connected apps and usage history (Art. 17 GDPR). This can&apos;t be undone.
            Favorites stored only in this browser are not affected.
          </p>
        </div>
        <div className="px-5 pb-5">{user.email && <DeleteAccountForm email={user.email} />}</div>
      </section>
    </div>
  );
}
