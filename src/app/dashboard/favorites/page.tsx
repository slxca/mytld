import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { auth } from "@/auth";
import { FavoritesDashboard } from "@/components/favorites-dashboard";
import { getFavorites } from "../../actions";

export const metadata: Metadata = { title: "Favorites · Dashboard" };

export default async function DashboardFavoritesPage() {
  const session = await auth();

  if (!session?.user?.id) {
    redirect("/login?callbackUrl=/dashboard/favorites");
  }

  const favorites = await getFavorites().catch(() => []);

  return <FavoritesDashboard authed initialFavorites={favorites} embedded />;
}
