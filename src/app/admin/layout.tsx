import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { auth, hasRole } from "@/auth";
import { AdminTabs, AdminTitle } from "@/components/admin/admin-tabs";

export const metadata: Metadata = { title: "Admin", robots: { index: false, follow: false } };

export default async function AdminLayout({ children }: LayoutProps<"/admin">) {
  const session = await auth();

  // 404 instead of 403: don't reveal that the area exists.
  if (!hasRole(session?.user?.role, "analyst")) notFound();

  const role = session!.user.role;

  return (
    <main className="mx-auto w-full max-w-[1120px] flex-1 px-5 pb-24 pt-10 sm:pt-14">
      <div className="md:grid md:grid-cols-[200px_minmax(0,1fr)] md:gap-12">
        <aside className="md:sticky md:top-20 md:self-start">
          <p className="eyebrow mb-4 hidden items-center gap-2 md:flex">
            Admin
            <span className="rounded border border-brand/30 bg-brand/10 px-1.5 py-0.5 text-[10px] text-brand">{role}</span>
          </p>
          <AdminTabs isAdmin={hasRole(role, "admin")} />
        </aside>

        <div className="mt-8 min-w-0 md:mt-0">
          <AdminTitle />
          {children}
        </div>
      </div>
    </main>
  );
}
