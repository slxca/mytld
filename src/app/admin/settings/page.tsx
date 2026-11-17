import { notFound } from "next/navigation";
import { auth, hasRole } from "@/auth";
import { SettingsForm } from "@/components/admin/settings-form";
import { getSettings } from "@/lib/settings";

export const metadata = { title: "Settings · Admin" };

export default async function AdminSettingsPage() {
  const session = await auth();
  if (!hasRole(session?.user?.role, "admin")) notFound();

  return <SettingsForm settings={await getSettings()} />;
}
