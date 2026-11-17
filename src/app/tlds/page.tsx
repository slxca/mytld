import type { Metadata } from "next";
import Link from "next/link";
import { auth } from "@/auth";
import { TldBrowser } from "@/components/tld-browser";
import { ALL_TLDS } from "@/lib/tlds";
import { getFavorites } from "../actions";

export const metadata: Metadata = {
  title: "Supported endings",
  description: `All ${ALL_TLDS.length} domain endings my.tld checks. Filter by type and length, and pin your favorites.`,
  alternates: { canonical: "/tlds" },
};

export default async function TldsPage() {
  const session = await auth();
  const user = session?.user?.id ? session.user : null;
  const favorites = user ? await getFavorites().catch(() => []) : [];

  return (
    <main className="mx-auto w-full max-w-[720px] flex-1 px-5 pb-24 pt-14 sm:pt-20">
      <p className="eyebrow">Endings</p>
      <h1 className="mt-4 font-display text-[40px] font-bold leading-[1.05] tracking-[-0.05em]">{ALL_TLDS.length} supported endings.</h1>
      <p className="mt-4 max-w-[34rem] text-[15px] leading-7 text-muted">
        Every ending my.tld checks. Pin the ones you care about and they&apos;re checked and listed first in every{" "}
        <Link href="/" className="text-fg underline decoration-line-strong underline-offset-4 hover:decoration-brand">
          search
        </Link>
        .
      </p>
      <div className="mt-10">
        <TldBrowser authed={Boolean(user)} initialFavorites={favorites} />
      </div>
    </main>
  );
}
