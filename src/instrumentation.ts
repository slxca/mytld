export async function register() {
  if (process.env.NEXT_RUNTIME === "nodejs") {
    // Warm the IANA RDAP bootstrap so the first search doesn't pay for it.
    const { engine } = await import("@/server/lookup");
    engine.warmup().catch(() => {});
  }
}
