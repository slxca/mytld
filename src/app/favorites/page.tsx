import type { Metadata } from "next";
import { auth } from "@/auth";
import { FavoritesDashboard } from "@/components/favorites-dashboard";
import { getFavorites } from "../actions";

export const metadata: Metadata = { title: "Favorites", robots: { index: false } };

export default async function FavoritesPage() {
  const session = await auth();
  const user = session?.user?.id ? session.user : null;
  const favorites = user ? await getFavorites().catch(() => []) : [];

  return (
    <main className="mx-auto w-full max-w-[720px] flex-1 px-5 pb-24 pt-14 sm:pt-20">
      <FavoritesDashboard authed={Boolean(user)} initialFavorites={favorites} />
    </main>
  );
}
