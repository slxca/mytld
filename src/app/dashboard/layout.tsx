import type { Metadata } from "next";
import { auth } from "@/auth";
import { DashboardTabs, DashboardTitle } from "@/components/dashboard/dashboard-tabs";

export const metadata: Metadata = { robots: { index: false } };

export default async function DashboardLayout({ children }: LayoutProps<"/dashboard">) {
  const session = await auth();

  // Each page redirects to sign-in with its own callbackUrl.
  if (!session?.user?.id) {
    return children;
  }

  const name = session.user.name?.split(" ")[0] ?? null;

  return (
    <main className="mx-auto w-full max-w-[1120px] flex-1 px-5 pb-24 pt-10 sm:pt-14">
      <div className="md:grid md:grid-cols-[200px_minmax(0,1fr)] md:gap-12">
        <aside className="md:sticky md:top-20 md:self-start">
          <p className="eyebrow hidden md:block">Dashboard</p>
          <p className="mb-4 mt-2 hidden truncate text-sm text-fg md:block">{name ? `Hi, ${name}` : "Hi there"}</p>
          <DashboardTabs />
        </aside>

        <div className="mt-8 min-w-0 max-w-[760px] md:mt-0">
          <DashboardTitle />
          {children}
        </div>
      </div>
    </main>
  );
}
