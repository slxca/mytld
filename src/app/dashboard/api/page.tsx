import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { auth } from "@/auth";
import { ApiDashboard } from "@/components/dashboard/api-dashboard";
import { CREDITS_CONTACT } from "@/lib/api-keys";
import { getUsage } from "@/lib/api-usage";
import { getSettings } from "@/lib/settings";

export const metadata: Metadata = { title: "API · Dashboard" };

export default async function ApiPage() {
  // Layout and page render in parallel, so the page guards itself too.
  const session = await auth();

  if (!session?.user?.id) {
    redirect("/login?callbackUrl=/dashboard/api");
  }

  const [initial, settings] = await Promise.all([getUsage(session.user.id), getSettings()]);

  return (
    <>
      <p className="max-w-[34rem] text-sm leading-6 text-muted">
        New accounts get {settings.defaultCredits.toLocaleString("en-US")} tokens. One checked TLD costs one token; invalid requests cost nothing. Need more? Write to{" "}
        <a href={`mailto:${CREDITS_CONTACT}`} className="text-fg underline decoration-line-strong underline-offset-4 hover:decoration-fg">
          {CREDITS_CONTACT}
        </a>
        .
      </p>

      <ApiDashboard initial={initial} />
    </>
  );
}
