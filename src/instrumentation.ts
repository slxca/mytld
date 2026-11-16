export async function register() {
  if (process.env.NEXT_RUNTIME === "nodejs") {
    // Warm the IANA RDAP bootstrap so the first search doesn't pay for it.
    const { getRdapBootstrap } = await import("@/lib/lookup/rdap");
    getRdapBootstrap().catch(() => {});
  }
}
