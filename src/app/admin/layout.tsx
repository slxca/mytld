import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { auth, hasRole } from "@/auth";
import { AdminTabs } from "@/components/admin/admin-tabs";

export const metadata: Metadata = { title: "Admin", robots: { index: false, follow: false } };

export default async function AdminLayout({ children }: LayoutProps<"/admin">) {
  const session = await auth();

  // 404 instead of 403: don't reveal that the area exists.
  if (!hasRole(session?.user?.role, "analyst")) notFound();

  const role = session!.user.role;
  const name = session!.user.name?.split(" ")[0] ?? null;

  return (
    <main className="mx-auto w-full max-w-[960px] flex-1 px-5 pb-24 pt-10 sm:pt-14">
      <p className="eyebrow">
        Admin · <span className="text-brand">{role}</span>
      </p>
      <h1 className="mt-3 font-display text-[32px] font-bold leading-none tracking-[-0.05em]">{name ? `Hi, ${name}.` : "Control room."}</h1>

      <div className="mt-8">
        <AdminTabs isAdmin={hasRole(role, "admin")} />
      </div>

      <div className="mt-8">{children}</div>
    </main>
  );
}
