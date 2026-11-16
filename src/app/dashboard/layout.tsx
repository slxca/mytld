import type { Metadata } from "next";
import { auth } from "@/auth";
import { DashboardTabs } from "@/components/dashboard/dashboard-tabs";

export const metadata: Metadata = { robots: { index: false } };

export default async function DashboardLayout({ children }: LayoutProps<"/dashboard">) {
  const session = await auth();

  // Each page redirects to sign-in with its own callbackUrl.
  if (!session?.user?.id) {
    return children;
  }

  const name = session.user.name?.split(" ")[0] ?? null;

  return (
    <main className="mx-auto w-full max-w-[720px] flex-1 px-5 pb-24 pt-10 sm:pt-14">
      <p className="eyebrow">Dashboard</p>
      <h1 className="mt-3 font-display text-[32px] font-bold leading-none tracking-[-0.05em]">{name ? `Hi, ${name}.` : "Hi there."}</h1>

      <div className="mt-8">
        <DashboardTabs />
      </div>

      <div className="mt-8">{children}</div>
    </main>
  );
}
