import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { auth, hasRole } from "@/auth";
import { AdminTabs } from "@/components/admin/admin-tabs";

export const metadata: Metadata = { title: "Admin", robots: { index: false, follow: false } };

export default async function AdminLayout({ children }: LayoutProps<"/admin">) {
  const session = await auth();
  // 404 instead of 403: don't reveal that the area exists.
  if (!hasRole(session?.user?.role, "analyst")) notFound();
  const isAdmin = hasRole(session!.user.role, "admin");

  return (
    <main className="mx-auto w-full max-w-[960px] flex-1 px-5 pb-24 pt-10">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="eyebrow">Admin · {session!.user.role}</p>
          <h1 className="mt-3 font-display text-[32px] font-bold leading-none tracking-[-0.05em]">Control room.</h1>
        </div>
        <AdminTabs isAdmin={isAdmin} />
      </div>
      <div className="mt-10">{children}</div>
    </main>
  );
}
