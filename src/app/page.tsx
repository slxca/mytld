import { headers } from "next/headers";
import { Search } from "@/components/search";
import { ALL_TLDS } from "@/lib/tlds";
import { geoTldFrom } from "@/server/geo";

export default async function Home({ searchParams }: PageProps<"/">) {
  const [sp, h] = await Promise.all([searchParams, headers()]);
  const geoTld = geoTldFrom(h);
  const q = typeof sp.q === "string" ? sp.q.slice(0, 100) : "";

  const hero = (
    <div className="relative mb-10">
      <h1 className="font-display text-[44px] font-bold leading-[1.02] tracking-[-0.05em] sm:text-6xl">
        Find a domain that’s <span className="text-brand">still free</span>.
      </h1>
      <p className="mt-5 max-w-[40rem] text-[15px] leading-7 text-muted">
        One name, <span className="text-fg">{ALL_TLDS.length} endings</span>, checked at once. Taken names show up instantly via DNS. A name is only marked available once the registry confirms it. Free, no sign-up.
      </p>
    </div>
  );

  return (
    <main className="mx-auto w-full max-w-[1120px] flex-1 px-5 pb-24 pt-14 sm:pt-20">
      <Search initialQuery={q} geoTld={geoTld} hero={hero} />
    </main>
  );
}
